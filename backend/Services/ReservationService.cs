// Core reservation lifecycle service covering holds, idempotent payments, ticket issuance,
// rescheduling with fare difference settlement, cancellations, refunds, and SkyMiles accrual.
using System.Security.Cryptography;
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Middleware;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using AutoMapper;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

/// <summary>
/// Coordinates atomic seat reservations, gateway charges, e-ticket numbering, and policy-bound refunds.
/// </summary>
public class ReservationService : IReservationService
{
    private readonly ArsDbContext _db;
    private readonly IFlightRepository _flightRepo;
    private readonly IReservationRepository _resRepo;
    private readonly IUnitOfWork _uow;
    private readonly IMapper _mapper;
    private readonly IPaymentGateway _paymentGateway;

    public ReservationService(
        ArsDbContext db,
        IFlightRepository flightRepo,
        IReservationRepository resRepo,
        IUnitOfWork uow,
        IMapper mapper,
        IPaymentGateway paymentGateway)
    {
        _db = db;
        _flightRepo = flightRepo;
        _resRepo = resRepo;
        _uow = uow;
        _mapper = mapper;
        _paymentGateway = paymentGateway;
    }

    public async Task<ReservationDetailDto> BlockReservationAsync(
        string userId,
        CreateReservationRequestDto dto,
        string? processedByUserId = null)
    {
        return await CreateHoldInternalAsync(userId, dto, processedByUserId);
    }

    public async Task<ReservationDetailDto> BuyReservationAsync(
        string userId,
        CreateReservationRequestDto dto,
        string? processedByUserId = null)
    {
        if (dto.Payment == null)
        {
            throw new ArgumentException("Card payment details are required to purchase tickets.");
        }

        if (string.IsNullOrWhiteSpace(dto.IdempotencyKey))
        {
            throw new ArgumentException("IdempotencyKey is required for payment.");
        }

        var existingPayment = await FindExistingPaymentByKeyAsync(dto.IdempotencyKey);
        if (existingPayment != null)
        {
            EnsureOwnerOrStaff(existingPayment.Reservation, userId, isStaff: processedByUserId != null);
            if (existingPayment.Status == "Succeeded")
            {
                return MapReservationDetail(existingPayment.Reservation);
            }
            if (existingPayment.Status == "Failed")
            {
                throw new PaymentFailedException(
                    existingPayment.FailureReason ?? "Payment previously failed.",
                    existingPayment.Reservation.BlockingNumber,
                    existingPayment.Reservation.Status);
            }
        }

        var holdReq = new CreateReservationRequestDto
        {
            TripType = dto.TripType,
            OnwardInventoryIds = dto.OnwardInventoryIds,
            ReturnInventoryIds = dto.ReturnInventoryIds,
            Passengers = dto.Passengers,
            PromotionId = dto.PromotionId,
            ForCheckout = true
        };

        var held = await CreateHoldInternalAsync(userId, holdReq, processedByUserId);
        return await PayReservationAsync(userId, new PayReservationRequestDto
        {
            ReservationCode = held.BlockingNumber!,
            IdempotencyKey = dto.IdempotencyKey.Trim(),
            Payment = dto.Payment
        }, isStaff: processedByUserId != null, processedByUserId: processedByUserId);
    }

    public async Task<ReservationDetailDto> PayReservationAsync(
        string userId,
        PayReservationRequestDto dto,
        bool isStaff = false,
        string? processedByUserId = null)
    {
        if (string.IsNullOrWhiteSpace(dto.IdempotencyKey))
        {
            throw new ArgumentException("IdempotencyKey is required.");
        }

        var trimmedKey = dto.IdempotencyKey.Trim();
        var existingByKey = await FindExistingPaymentByKeyAsync(trimmedKey);
        if (existingByKey != null)
        {
            EnsureOwnerOrStaff(existingByKey.Reservation, userId, isStaff);
            if (existingByKey.Status == "Succeeded")
            {
                return MapReservationDetail(existingByKey.Reservation);
            }
            if (existingByKey.Status == "Failed")
            {
                throw new PaymentFailedException(
                    existingByKey.FailureReason ?? "Payment previously failed.",
                    existingByKey.Reservation.BlockingNumber,
                    existingByKey.Reservation.Status);
            }
        }

        var reservation = await _resRepo.GetByCodeWithDetailsAsync(dto.ReservationCode)
            ?? throw new KeyNotFoundException($"Reservation '{dto.ReservationCode}' not found.");

        EnsureOwnerOrStaff(reservation, userId, isStaff);

        if (reservation.Status != "Blocked")
        {
            throw new InvalidOperationException($"Only Held/Blocked reservations can be paid. Current status: {reservation.Status}.");
        }

        var nowUtc = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(nowUtc);
        var isExpired = (reservation.HoldExpiresAtUtc.HasValue && nowUtc > reservation.HoldExpiresAtUtc.Value) ||
                        (reservation.ConfirmByDate.HasValue && today > reservation.ConfirmByDate.Value);

        if (isExpired)
        {
            await using var expTx = await _uow.BeginTransactionAsync();
            var pax = reservation.ReservationPassengerTypes.Sum(p => p.Quantity);
            foreach (var leg in reservation.ReservationLegs)
            {
                leg.SeatInventory.AvailableSeats += pax;
            }
            reservation.Status = "Expired";
            reservation.CancellationNumber ??= await GenerateUniqueCodeAsync("EXP");
            await SaveWithConcurrencyGuardAsync();
            await expTx.CommitAsync();
            throw new InvalidOperationException("Reservation hold has expired and held seats have been released.");
        }

        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();
        var taxPolicy = await _db.AirlinePolicies.FirstOrDefaultAsync(p => p.PolicyKey == "TaxRatePercent");
        var taxRatePercent = decimal.TryParse(taxPolicy?.PolicyValue, out var t) ? t : 10m;

        var paxCounts = reservation.ReservationPassengerTypes
            .Select(p => new PassengerCountDto { PassengerTypeId = p.PassengerTypeId, Quantity = p.Quantity })
            .ToList();
        var totalPax = paxCounts.Sum(p => p.Quantity);

        decimal subtotal = 0m;
        foreach (var leg in reservation.ReservationLegs)
        {
            var inv = leg.SeatInventory;
            var recomputedLegFare = PricingService.ComputeLegFare(
                inv.BaseFare,
                inv.FlightSchedule.FlightDate,
                paxCounts,
                rules,
                passengerTypes);
            leg.FareAmount = recomputedLegFare;
            subtotal += recomputedLegFare;
        }

        decimal discountPercent = reservation.Promotion?.DiscountPercent ?? 0m;
        var (_, _, recomputedTotal) = PricingService.ComputeTotals(subtotal, discountPercent, taxRatePercent);
        reservation.TotalAmount = recomputedTotal;

        var gatewayResult = await _paymentGateway.ChargeAsync(new PaymentGatewayRequest
        {
            CardholderName = dto.Payment.CardholderName,
            CardNumber = dto.Payment.CardNumber,
            CardExpiry = dto.Payment.CardExpiry,
            Cvv = dto.Payment.Cvv,
            Amount = recomputedTotal,
            Currency = "USD",
            IdempotencyKey = trimmedKey
        });

        await using var payTx = await _uow.BeginTransactionAsync();

        if (!gatewayResult.Succeeded)
        {
            var failedPayment = new Payment
            {
                ReservationId = reservation.ReservationId,
                PaymentType = "Charge",
                Status = "Failed",
                Amount = recomputedTotal,
                CardLast4 = gatewayResult.CardLast4,
                CardBrand = gatewayResult.CardBrand,
                CardExpiry = gatewayResult.CardExpiry,
                IdempotencyKey = trimmedKey,
                FailureReason = gatewayResult.FailureReason,
                ProcessedByUserId = processedByUserId,
                PaymentDate = DateTime.UtcNow
            };
            _db.Payments.Add(failedPayment);
            await _uow.SaveChangesAsync();
            await payTx.CommitAsync();

            throw new PaymentFailedException(
                gatewayResult.FailureReason ?? "Payment was declined.",
                reservation.BlockingNumber,
                reservation.Status);
        }

        var tripMiles = (int)Math.Round(
            reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPax);

        reservation.Status = "Confirmed";
        reservation.ConfirmationNumber = await GenerateUniqueCodeAsync("CNF");
        reservation.TicketNumber = await GenerateUniqueTicketNumberAsync();
        if (!string.IsNullOrEmpty(processedByUserId))
        {
            reservation.ProcessedByUserId = processedByUserId;
        }

        var succeededPayment = new Payment
        {
            ReservationId = reservation.ReservationId,
            PaymentType = "Charge",
            Status = "Succeeded",
            Amount = recomputedTotal,
            CardLast4 = gatewayResult.CardLast4,
            CardBrand = gatewayResult.CardBrand,
            CardExpiry = gatewayResult.CardExpiry,
            IdempotencyKey = trimmedKey,
            GatewayTransactionId = gatewayResult.TransactionId,
            ProcessedByUserId = processedByUserId,
            PaymentDate = DateTime.UtcNow
        };
        _db.Payments.Add(succeededPayment);

        reservation.Customer.SkyMiles += tripMiles;

        await SaveWithConcurrencyGuardAsync();
        await payTx.CommitAsync();

        var updated = await _resRepo.GetByIdWithDetailsAsync(reservation.ReservationId)!;
        var detail = MapReservationDetail(updated!);
        detail.SkyMilesChanged = tripMiles;
        return detail;
    }

    public async Task<ReservationDetailDto> ConfirmBlockedReservationAsync(
        string userId,
        ConfirmReservationRequestDto dto,
        bool isStaff = false,
        string? processedByUserId = null)
    {
        if (dto.Payment == null)
        {
            throw new ArgumentException("Direct ticket confirmation without card payment is not allowed. Provide card payment details.");
        }

        if (string.IsNullOrWhiteSpace(dto.IdempotencyKey))
        {
            throw new ArgumentException("IdempotencyKey is required.");
        }

        return await PayReservationAsync(userId, new PayReservationRequestDto
        {
            ReservationCode = dto.BlockingNumber,
            IdempotencyKey = dto.IdempotencyKey,
            Payment = dto.Payment
        }, isStaff, processedByUserId);
    }

    public async Task<ReservationDetailDto> RescheduleReservationAsync(
        string userId,
        RescheduleReservationRequestDto dto,
        bool isStaff = false,
        string? processedByUserId = null)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(dto.ConfirmationNumber)
            ?? throw new KeyNotFoundException($"Confirmed reservation '{dto.ConfirmationNumber}' not found.");

        EnsureOwnerOrStaff(reservation, userId, isStaff);

        if (reservation.Status != "Confirmed")
        {
            throw new InvalidOperationException("Only paid and confirmed tickets can be rescheduled.");
        }

        if (dto.NewOnwardInventoryIds.Count == 0)
        {
            throw new ArgumentException("At least one new onward flight leg must be selected.");
        }

        if (reservation.TripType == "RoundTrip" && dto.NewReturnInventoryIds.Count == 0)
        {
            throw new ArgumentException("New return flight leg(s) must be selected for round-trip rescheduling.");
        }

        if (!string.IsNullOrWhiteSpace(dto.IdempotencyKey))
        {
            var existingPay = await FindExistingPaymentByKeyAsync(dto.IdempotencyKey.Trim());
            if (existingPay != null && existingPay.ReservationId == reservation.ReservationId)
            {
                if (existingPay.Status == "Succeeded")
                {
                    return MapReservationDetail(reservation);
                }
                if (existingPay.Status == "Failed")
                {
                    throw new PaymentFailedException(
                        existingPay.FailureReason ?? "Reschedule payment failed.",
                        reservation.ConfirmationNumber,
                        reservation.Status);
                }
            }
        }

        var passengers = reservation.ReservationPassengerTypes
            .Select(p => new PassengerCountDto { PassengerTypeId = p.PassengerTypeId, Quantity = p.Quantity })
            .ToList();
        var totalPassengers = passengers.Sum(p => p.Quantity);

        var newInventoryIds = dto.NewOnwardInventoryIds.Concat(dto.NewReturnInventoryIds).Distinct().ToList();
        var newInventories = await _flightRepo.GetInventoriesByIdsAsync(newInventoryIds);
        if (newInventories.Count != newInventoryIds.Count)
        {
            throw new KeyNotFoundException("One or more newly selected flight legs were not found.");
        }

        var invDict = newInventories.ToDictionary(i => i.InventoryId);
        var orderedNewEntries = dto.NewOnwardInventoryIds
            .Select((id, idx) => (Inventory: invDict[id], Direction: "Onward", Order: (byte)(idx + 1)))
            .Concat(dto.NewReturnInventoryIds
                .Select((id, idx) => (Inventory: invDict[id], Direction: "Return", Order: (byte)(idx + 1))))
            .ToList();

        var nowUtc = DateTime.UtcNow;
        if (orderedNewEntries.Any(x => (x.Inventory.FlightSchedule.CurrentDeparture ?? x.Inventory.FlightSchedule.ScheduledDeparture) <= nowUtc))
        {
            throw new InvalidOperationException("Cannot reschedule to flights that have already departed or are in the past.");
        }

        var oldLegCounts = reservation.ReservationLegs
            .GroupBy(l => l.InventoryId)
            .ToDictionary(g => g.Key, g => g.Count() * totalPassengers);

        var newLegCounts = orderedNewEntries
            .GroupBy(x => x.Inventory.InventoryId)
            .ToDictionary(g => g.Key, g => g.Count() * totalPassengers);

        foreach (var entry in orderedNewEntries)
        {
            var fs = entry.Inventory.FlightSchedule;
            if (!fs.Flight.IsOperational || fs.Status is "Cancelled" or "Departed" or "Arrived")
            {
                throw new InvalidOperationException($"Flight {fs.Flight.FlightNumber} is unavailable.");
            }
        }

        foreach (var kvp in newLegCounts)
        {
            var inv = invDict[kvp.Key];
            var releasedIfSame = oldLegCounts.TryGetValue(kvp.Key, out var oldReq) ? oldReq : 0;
            if (inv.AvailableSeats + releasedIfSame < kvp.Value)
            {
                throw new InvalidOperationException(
                    $"Rescheduling to that date is not possible: insufficient seats on {inv.FlightSchedule.Flight.FlightNumber}.");
            }
        }

        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();
        var policies = await _db.AirlinePolicies.ToListAsync();
        var taxRatePercent = decimal.TryParse(
            policies.FirstOrDefault(p => p.PolicyKey == "TaxRatePercent")?.PolicyValue,
            out var t) ? t : 10m;
        var rescheduleFee = decimal.TryParse(
            policies.FirstOrDefault(p => p.PolicyKey == "RescheduleFee")?.PolicyValue,
            out var f) ? f : 0m;

        decimal newSubtotal = 0m;
        decimal newDistanceMiles = 0m;
        var newLegs = new List<ReservationLeg>();

        foreach (var entry in orderedNewEntries)
        {
            var legFare = PricingService.ComputeLegFare(
                entry.Inventory.BaseFare,
                entry.Inventory.FlightSchedule.FlightDate,
                passengers,
                rules,
                passengerTypes);
            newSubtotal += legFare;
            newDistanceMiles += entry.Inventory.FlightSchedule.Flight.Route.DistanceMiles;

            newLegs.Add(new ReservationLeg
            {
                ReservationId = reservation.ReservationId,
                InventoryId = entry.Inventory.InventoryId,
                LegOrder = entry.Order,
                Direction = entry.Direction,
                FareAmount = legFare
            });
        }

        decimal discountPercent = reservation.Promotion?.DiscountPercent ?? 0m;
        var (_, _, newTicketTotal) = PricingService.ComputeTotals(newSubtotal, discountPercent, taxRatePercent);
        var newGrandTotal = Math.Round(newTicketTotal + rescheduleFee, 2, MidpointRounding.AwayFromZero);
        var oldTotal = reservation.TotalAmount;
        var priceDiff = Math.Round(newGrandTotal - oldTotal, 2, MidpointRounding.AwayFromZero);

        PaymentGatewayResult? chargeResult = null;
        if (priceDiff > 0m)
        {
            if (dto.Payment == null)
            {
                throw new ArgumentException($"Card payment details are required to pay the fare and reschedule difference of ${priceDiff:F2}.");
            }
            if (string.IsNullOrWhiteSpace(dto.IdempotencyKey))
            {
                throw new ArgumentException("IdempotencyKey is required for fare difference payment.");
            }

            chargeResult = await _paymentGateway.ChargeAsync(new PaymentGatewayRequest
            {
                CardholderName = dto.Payment.CardholderName,
                CardNumber = dto.Payment.CardNumber,
                CardExpiry = dto.Payment.CardExpiry,
                Cvv = dto.Payment.Cvv,
                Amount = priceDiff,
                Currency = "USD",
                IdempotencyKey = dto.IdempotencyKey.Trim()
            });

            if (!chargeResult.Succeeded)
            {
                await using var failTx = await _uow.BeginTransactionAsync();
                _db.Payments.Add(new Payment
                {
                    ReservationId = reservation.ReservationId,
                    PaymentType = "Charge",
                    Status = "Failed",
                    Amount = priceDiff,
                    CardLast4 = chargeResult.CardLast4,
                    CardBrand = chargeResult.CardBrand,
                    CardExpiry = chargeResult.CardExpiry,
                    IdempotencyKey = dto.IdempotencyKey.Trim(),
                    FailureReason = chargeResult.FailureReason,
                    ProcessedByUserId = processedByUserId,
                    PaymentDate = DateTime.UtcNow
                });
                await _uow.SaveChangesAsync();
                await failTx.CommitAsync();

                throw new PaymentFailedException(
                    chargeResult.FailureReason ?? "Reschedule payment declined.",
                    reservation.ConfirmationNumber,
                    reservation.Status);
            }
        }

        await using var tx = await _uow.BeginTransactionAsync();

        var oldMiles = (int)Math.Round(
            reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPassengers);

        foreach (var oldLeg in reservation.ReservationLegs)
        {
            oldLeg.SeatInventory.AvailableSeats += totalPassengers;
        }

        foreach (var kvp in newLegCounts)
        {
            invDict[kvp.Key].AvailableSeats -= kvp.Value;
        }

        _db.ReservationLegs.RemoveRange(reservation.ReservationLegs);
        await _db.SaveChangesAsync();

        foreach (var nl in newLegs)
        {
            await _db.ReservationLegs.AddAsync(nl);
        }

        if (priceDiff > 0m && chargeResult != null)
        {
            _db.Payments.Add(new Payment
            {
                ReservationId = reservation.ReservationId,
                PaymentType = "Charge",
                Status = "Succeeded",
                Amount = priceDiff,
                CardLast4 = chargeResult.CardLast4,
                CardBrand = chargeResult.CardBrand,
                CardExpiry = chargeResult.CardExpiry,
                IdempotencyKey = dto.IdempotencyKey!.Trim(),
                GatewayTransactionId = chargeResult.TransactionId,
                ProcessedByUserId = processedByUserId,
                PaymentDate = DateTime.UtcNow
            });
        }
        else if (priceDiff < 0m)
        {
            var refundReq = Math.Abs(priceDiff);
            var (actualRefund, parentCharge) = ComputeBoundedRefund(reservation, refundReq);
            if (actualRefund > 0m && parentCharge != null)
            {
                _db.Payments.Add(new Payment
                {
                    ReservationId = reservation.ReservationId,
                    PaymentType = "Refund",
                    Status = "Succeeded",
                    Amount = actualRefund,
                    CardLast4 = parentCharge.CardLast4,
                    CardBrand = parentCharge.CardBrand,
                    CardExpiry = parentCharge.CardExpiry,
                    ParentPaymentId = parentCharge.PaymentId,
                    GatewayTransactionId = $"REF-{Convert.ToHexString(RandomNumberGenerator.GetBytes(5))}",
                    ProcessedByUserId = processedByUserId,
                    PaymentDate = DateTime.UtcNow
                });
                parentCharge.Status = actualRefund >= parentCharge.Amount ? "Refunded" : "PartiallyRefunded";
            }
        }

        var newMiles = (int)Math.Round(newDistanceMiles * totalPassengers);
        var milesDiff = newMiles - oldMiles;
        reservation.Customer.SkyMiles = Math.Max(0, reservation.Customer.SkyMiles + milesDiff);

        reservation.TotalAmount = newGrandTotal;
        reservation.ConfirmationNumber = await GenerateUniqueCodeAsync("CNF");
        reservation.TicketNumber = await GenerateUniqueTicketNumberAsync();
        if (!string.IsNullOrEmpty(processedByUserId))
        {
            reservation.ProcessedByUserId = processedByUserId;
        }

        await SaveWithConcurrencyGuardAsync();
        await tx.CommitAsync();

        var reloaded = await _resRepo.GetByIdWithDetailsAsync(reservation.ReservationId)!;
        var detail = MapReservationDetail(reloaded!);
        detail.PriceDifferencePaidOrRefunded = priceDiff;
        detail.SkyMilesChanged = milesDiff;
        return detail;
    }

    public async Task<CancelPreviewDto> GetCancelPreviewAsync(string userId, string code, bool isStaff = false)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(code)
            ?? throw new KeyNotFoundException($"Reservation '{code}' not found.");

        EnsureOwnerOrStaff(reservation, userId, isStaff);

        if (reservation.Status is "Cancelled" or "Expired")
        {
            throw new InvalidOperationException($"Reservation is already {reservation.Status}.");
        }

        var policies = await _db.CancellationPolicies.OrderByDescending(c => c.MinDaysBefore).ToListAsync();
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var earliestDate = reservation.ReservationLegs.Min(l => l.SeatInventory.FlightSchedule.FlightDate);
        var daysBefore = Math.Max(0, earliestDate.DayNumber - today.DayNumber);

        decimal refundPercent = 0m;
        decimal refundAmount = 0m;
        int skyMilesToDeduct = 0;

        if (reservation.Status == "Confirmed")
        {
            var matched = policies.FirstOrDefault(p => daysBefore >= p.MinDaysBefore && daysBefore <= p.MaxDaysBefore)
                          ?? policies.OrderBy(p => p.MinDaysBefore).FirstOrDefault();
            refundPercent = matched?.RefundPercent ?? 0m;
            var rawRefund = Math.Round(reservation.TotalAmount * (refundPercent / 100m), 2, MidpointRounding.AwayFromZero);
            var (bounded, _) = ComputeBoundedRefund(reservation, rawRefund);
            refundAmount = bounded;
            var totalPax = reservation.ReservationPassengerTypes.Sum(p => p.Quantity);
            skyMilesToDeduct = (int)Math.Round(
                reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPax);
        }

        return new CancelPreviewDto
        {
            Reservation = MapReservationDetail(reservation),
            DaysBeforeDeparture = daysBefore,
            RefundPercent = refundPercent,
            RefundAmount = refundAmount,
            SkyMilesToDeduct = skyMilesToDeduct,
            CancellationPolicies = _mapper.Map<List<CancellationPolicyDto>>(policies)
        };
    }

    public async Task<ReservationDetailDto> CancelReservationAsync(
        string userId,
        CancelReservationRequestDto dto,
        bool isStaff = false,
        string? processedByUserId = null)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(dto.ReservationCode)
            ?? throw new KeyNotFoundException($"Reservation '{dto.ReservationCode}' not found.");

        EnsureOwnerOrStaff(reservation, userId, isStaff);

        if (reservation.Status is "Cancelled" or "Expired")
        {
            throw new InvalidOperationException($"Reservation is already {reservation.Status}.");
        }

        var wasConfirmed = reservation.Status == "Confirmed";
        var totalPax = reservation.ReservationPassengerTypes.Sum(p => p.Quantity);

        await using var tx = await _uow.BeginTransactionAsync();

        foreach (var leg in reservation.ReservationLegs)
        {
            leg.SeatInventory.AvailableSeats += totalPax;
        }

        int milesDeducted = 0;
        if (wasConfirmed)
        {
            var policies = await _db.CancellationPolicies.ToListAsync();
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            var earliestDate = reservation.ReservationLegs.Min(l => l.SeatInventory.FlightSchedule.FlightDate);
            var daysBefore = Math.Max(0, earliestDate.DayNumber - today.DayNumber);

            var matched = policies.FirstOrDefault(p => daysBefore >= p.MinDaysBefore && daysBefore <= p.MaxDaysBefore)
                          ?? policies.OrderBy(p => p.MinDaysBefore).FirstOrDefault();
            var refundPercent = matched?.RefundPercent ?? 0m;
            var rawRefund = Math.Round(reservation.TotalAmount * (refundPercent / 100m), 2, MidpointRounding.AwayFromZero);
            var (actualRefund, parentCharge) = ComputeBoundedRefund(reservation, rawRefund);

            reservation.RefundAmount = (reservation.RefundAmount ?? 0m) + actualRefund;

            if (actualRefund > 0m && parentCharge != null)
            {
                _db.Payments.Add(new Payment
                {
                    ReservationId = reservation.ReservationId,
                    PaymentType = "Refund",
                    Status = "Succeeded",
                    Amount = actualRefund,
                    CardLast4 = parentCharge.CardLast4,
                    CardBrand = parentCharge.CardBrand,
                    CardExpiry = parentCharge.CardExpiry,
                    ParentPaymentId = parentCharge.PaymentId,
                    GatewayTransactionId = $"REF-{Convert.ToHexString(RandomNumberGenerator.GetBytes(5))}",
                    ProcessedByUserId = processedByUserId,
                    PaymentDate = DateTime.UtcNow
                });

                parentCharge.Status = actualRefund >= parentCharge.Amount ? "Refunded" : "PartiallyRefunded";
            }

            milesDeducted = (int)Math.Round(
                reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPax);
            reservation.Customer.SkyMiles = Math.Max(0, reservation.Customer.SkyMiles - milesDeducted);
        }

        reservation.Status = "Cancelled";
        reservation.CancellationNumber = await GenerateUniqueCodeAsync("CXL");
        if (!string.IsNullOrEmpty(processedByUserId))
        {
            reservation.ProcessedByUserId = processedByUserId;
        }

        await SaveWithConcurrencyGuardAsync();
        await tx.CommitAsync();

        var reloaded = await _resRepo.GetByIdWithDetailsAsync(reservation.ReservationId)!;
        var detail = MapReservationDetail(reloaded!);
        if (wasConfirmed)
        {
            detail.SkyMilesChanged = -milesDeducted;
        }
        return detail;
    }

    public async Task<ReservationDetailDto> GetReservationStatusAsync(string userId, string code, bool isStaff = false)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(code)
            ?? throw new KeyNotFoundException($"Reservation '{code}' not found.");

        EnsureOwnerOrStaff(reservation, userId, isStaff);
        return MapReservationDetail(reservation);
    }

    public async Task<List<ReservationDetailDto>> GetMyReservationsAsync(string userId, string? status = null)
    {
        var list = await _resRepo.GetByUserIdWithDetailsAsync(userId, status);
        return list.Select(MapReservationDetail).ToList();
    }

    private async Task<ReservationDetailDto> CreateHoldInternalAsync(
        string userId,
        CreateReservationRequestDto dto,
        string? processedByUserId)
    {
        if (dto.TripType is not ("OneWay" or "RoundTrip"))
        {
            throw new ArgumentException("TripType must be OneWay or RoundTrip.");
        }

        if (dto.OnwardInventoryIds.Count == 0)
        {
            throw new ArgumentException("At least one onward flight leg must be selected.");
        }

        if (dto.TripType == "RoundTrip" && dto.ReturnInventoryIds.Count == 0)
        {
            throw new ArgumentException("At least one return flight leg must be selected for round-trip.");
        }

        var validPassengers = dto.Passengers.Where(p => p.Quantity > 0).ToList();
        var totalPassengers = validPassengers.Sum(p => p.Quantity);
        if (totalPassengers <= 0)
        {
            throw new ArgumentException("At least one passenger is required.");
        }

        var customer = await _db.Customers
            .Include(c => c.UserAccount)
            .FirstOrDefaultAsync(c => c.UserId == userId)
            ?? throw new KeyNotFoundException("Customer profile not found.");

        await using var tx = await _uow.BeginTransactionAsync();

        var allInventoryIds = dto.OnwardInventoryIds.Concat(dto.ReturnInventoryIds).Distinct().ToList();
        var inventories = await _flightRepo.GetInventoriesByIdsAsync(allInventoryIds);
        if (inventories.Count != allInventoryIds.Count)
        {
            throw new KeyNotFoundException("One or more selected flight legs were not found.");
        }

        var invDict = inventories.ToDictionary(i => i.InventoryId);
        var orderedLegEntries = dto.OnwardInventoryIds
            .Select((id, idx) => (Inventory: invDict[id], Direction: "Onward", Order: (byte)(idx + 1)))
            .Concat(dto.ReturnInventoryIds
                .Select((id, idx) => (Inventory: invDict[id], Direction: "Return", Order: (byte)(idx + 1))))
            .ToList();

        var nowUtc = DateTime.UtcNow;
        var today = DateOnly.FromDateTime(nowUtc);
        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();
        var airlinePolicies = await _db.AirlinePolicies.ToListAsync();
        var blockCutoffDays = int.TryParse(
            airlinePolicies.FirstOrDefault(p => p.PolicyKey == "BlockCutoffDays")?.PolicyValue,
            out var c) ? c : 14;
        var taxRatePercent = decimal.TryParse(
            airlinePolicies.FirstOrDefault(p => p.PolicyKey == "TaxRatePercent")?.PolicyValue,
            out var t) ? t : 10m;
        var holdDurationMinutes = int.TryParse(
            airlinePolicies.FirstOrDefault(p => p.PolicyKey == "HoldDurationMinutes")?.PolicyValue,
            out var h) ? h : 30;

        DateOnly earliestDate = orderedLegEntries.Min(x => x.Inventory.FlightSchedule.FlightDate);
        var daysUntilDeparture = earliestDate.DayNumber - today.DayNumber;

        if (!dto.ForCheckout && daysUntilDeparture <= blockCutoffDays)
        {
            throw new InvalidOperationException(
                $"Free advance hold is not allowed within {blockCutoffDays} days of departure. Please proceed to direct payment.");
        }

        var legSeatCounts = orderedLegEntries
            .GroupBy(x => x.Inventory.InventoryId)
            .Select(g => (Inventory: g.First().Inventory, Required: g.Count() * totalPassengers));

        foreach (var item in legSeatCounts)
        {
            var fs = item.Inventory.FlightSchedule;
            if (!fs.Flight.IsOperational)
            {
                throw new InvalidOperationException($"Flight {fs.Flight.FlightNumber} is not operational.");
            }
            if (fs.Status is "Cancelled" or "Departed" or "Arrived")
            {
                throw new InvalidOperationException($"Flight {fs.Flight.FlightNumber} on {fs.FlightDate:yyyy-MM-dd} is {fs.Status} and cannot be booked.");
            }
            if ((fs.CurrentDeparture ?? fs.ScheduledDeparture) <= nowUtc)
            {
                throw new InvalidOperationException($"Flight {fs.Flight.FlightNumber} on {fs.FlightDate:yyyy-MM-dd} has already departed.");
            }
            if (item.Inventory.AvailableSeats < item.Required)
            {
                throw new InvalidOperationException($"Not enough available seats on flight {fs.Flight.FlightNumber}.");
            }
            item.Inventory.AvailableSeats -= item.Required;
        }

        decimal subtotal = 0m;
        var reservationLegs = new List<ReservationLeg>();

        foreach (var entry in orderedLegEntries)
        {
            var legFare = PricingService.ComputeLegFare(
                entry.Inventory.BaseFare,
                entry.Inventory.FlightSchedule.FlightDate,
                validPassengers,
                rules,
                passengerTypes);

            subtotal += legFare;
            reservationLegs.Add(new ReservationLeg
            {
                InventoryId = entry.Inventory.InventoryId,
                LegOrder = entry.Order,
                Direction = entry.Direction,
                FareAmount = legFare
            });
        }

        decimal discountPercent = 0m;
        int? appliedPromotionId = null;
        if (dto.PromotionId.HasValue)
        {
            var promo = await _db.Promotions.FirstOrDefaultAsync(p => p.PromotionId == dto.PromotionId.Value)
                ?? throw new KeyNotFoundException("Selected promotion not found.");
            if (promo.StartDate > today || promo.EndDate < today)
            {
                throw new InvalidOperationException("Selected promotion is no longer active.");
            }
            discountPercent = promo.DiscountPercent;
            appliedPromotionId = promo.PromotionId;
        }

        var (_, _, totalAmount) = PricingService.ComputeTotals(subtotal, discountPercent, taxRatePercent);

        DateOnly? confirmByDate = dto.ForCheckout ? earliestDate : earliestDate.AddDays(-blockCutoffDays);
        DateTime holdExpiresAtUtc = dto.ForCheckout || holdDurationMinutes < 30
            ? nowUtc.AddMinutes(Math.Max(1, holdDurationMinutes))
            : confirmByDate.Value.ToDateTime(new TimeOnly(23, 59, 59), DateTimeKind.Utc);

        var reservation = new Reservation
        {
            UserId = customer.UserId,
            PromotionId = appliedPromotionId,
            BlockingNumber = await GenerateUniqueCodeAsync("BLK"),
            Status = "Blocked",
            TripType = dto.TripType,
            BookingDate = nowUtc,
            ConfirmByDate = confirmByDate,
            HoldExpiresAtUtc = holdExpiresAtUtc,
            TotalAmount = totalAmount,
            ProcessedByUserId = processedByUserId
        };

        foreach (var p in validPassengers)
        {
            reservation.ReservationPassengerTypes.Add(new ReservationPassengerType
            {
                PassengerTypeId = p.PassengerTypeId,
                Quantity = p.Quantity
            });
        }

        foreach (var leg in reservationLegs)
        {
            reservation.ReservationLegs.Add(leg);
        }

        await _db.Reservations.AddAsync(reservation);
        await SaveWithConcurrencyGuardAsync();
        await tx.CommitAsync();

        var created = await _resRepo.GetByIdWithDetailsAsync(reservation.ReservationId)
            ?? throw new InvalidOperationException("Failed to reload created reservation.");
        return MapReservationDetail(created);
    }

    private async Task<Payment?> FindExistingPaymentByKeyAsync(string idempotencyKey)
    {
        var payment = await _db.Payments.FirstOrDefaultAsync(p => p.IdempotencyKey == idempotencyKey);
        if (payment == null) return null;
        var res = await _resRepo.GetByIdWithDetailsAsync(payment.ReservationId);
        if (res != null) payment.Reservation = res;
        return payment;
    }

    private static (decimal ActualRefund, Payment? ParentCharge) ComputeBoundedRefund(
        Reservation reservation,
        decimal requestedRefund)
    {
        var charges = reservation.Payments
            .Where(p => p.PaymentType == "Charge" && (p.Status is "Succeeded" or "PartiallyRefunded"))
            .OrderByDescending(p => p.PaymentDate)
            .ToList();

        var totalCollected = charges.Sum(p => p.Amount);
        var alreadyRefunded = reservation.Payments
            .Where(p => p.PaymentType == "Refund" && p.Status == "Succeeded")
            .Sum(p => p.Amount);

        var remaining = Math.Max(0m, Math.Round(totalCollected - alreadyRefunded, 2, MidpointRounding.AwayFromZero));
        var actualRefund = Math.Min(Math.Max(0m, requestedRefund), remaining);
        return (actualRefund, charges.FirstOrDefault());
    }

    private static void EnsureOwnerOrStaff(Reservation reservation, string userId, bool isStaff)
    {
        if (!isStaff && !reservation.UserId.Equals(userId, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have access to this reservation.");
        }
    }

    private async Task SaveWithConcurrencyGuardAsync()
    {
        try
        {
            await _uow.SaveChangesAsync();
        }
        catch (DbUpdateConcurrencyException ex)
        {
            throw new ConcurrencyConflictException(
                "One or more seats were just claimed by another passenger. Please refresh and try again.")
            {
                Data = { ["Inner"] = ex.Message }
            };
        }
    }

    public static ReservationDetailDto MapReservationDetail(Reservation r)
    {
        var legs = r.ReservationLegs
            .OrderBy(l => l.Direction == "Onward" ? 0 : 1)
            .ThenBy(l => l.LegOrder)
            .Select(l =>
            {
                var s = l.SeatInventory.FlightSchedule;
                var route = s.Flight.Route;
                var origin = route.OriginCity;
                var dest = route.DestinationCity;
                var hasChange = s.CurrentDeparture.HasValue || s.CurrentArrival.HasValue || s.Status == "Delayed" || s.Status == "Cancelled";

                return new ReservationLegDetailDto
                {
                    LegId = l.LegId,
                    InventoryId = l.InventoryId,
                    ScheduleId = s.ScheduleId,
                    LegOrder = l.LegOrder,
                    Direction = l.Direction,
                    FlightNumber = s.Flight.FlightNumber,
                    FlightDate = s.FlightDate,
                    OriginCity = $"{origin.CityName} ({origin.Region})",
                    DestinationCity = $"{dest.CityName} ({dest.Region})",
                    ScheduledDepartureUtc = s.ScheduledDeparture,
                    ScheduledArrivalUtc = s.ScheduledArrival,
                    OriginLocalDeparture = TimeZoneHelper.ConvertUtcToCityLocal(s.ScheduledDeparture, origin.TimeZone),
                    DestinationLocalArrival = TimeZoneHelper.ConvertUtcToCityLocal(s.ScheduledArrival, dest.TimeZone),
                    CurrentDepartureUtc = s.CurrentDeparture,
                    CurrentArrivalUtc = s.CurrentArrival,
                    OriginLocalCurrentDeparture = s.CurrentDeparture.HasValue
                        ? TimeZoneHelper.ConvertUtcToCityLocal(s.CurrentDeparture.Value, origin.TimeZone)
                        : null,
                    DestinationLocalCurrentArrival = s.CurrentArrival.HasValue
                        ? TimeZoneHelper.ConvertUtcToCityLocal(s.CurrentArrival.Value, dest.TimeZone)
                        : null,
                    HasLastMinuteChange = hasChange,
                    FlightStatus = s.Status,
                    CabinClassCode = l.SeatInventory.CabinClass.Code,
                    CabinClassName = l.SeatInventory.CabinClass.Name,
                    SmokingOptionCode = l.SeatInventory.SmokingOption.Code,
                    SmokingOptionName = l.SeatInventory.SmokingOption.Name,
                    DistanceMiles = route.DistanceMiles,
                    FareAmount = l.FareAmount
                };
            })
            .ToList();

        return new ReservationDetailDto
        {
            ReservationId = r.ReservationId,
            UserId = r.UserId,
            CustomerName = $"{r.Customer.UserAccount.FirstName} {r.Customer.UserAccount.LastName}",
            CustomerEmail = r.Customer.UserAccount.Email,
            PromotionId = r.PromotionId,
            PromotionDescription = r.Promotion?.Description,
            PromotionDiscountPercent = r.Promotion?.DiscountPercent,
            BlockingNumber = r.BlockingNumber,
            ConfirmationNumber = r.ConfirmationNumber,
            CancellationNumber = r.CancellationNumber,
            TicketNumber = r.TicketNumber,
            Status = r.Status,
            TripType = r.TripType,
            BookingDate = r.BookingDate,
            ConfirmByDate = r.ConfirmByDate,
            HoldExpiresAtUtc = r.HoldExpiresAtUtc,
            ReminderSentAt = r.ReminderSentAt,
            TotalAmount = r.TotalAmount,
            RefundAmount = r.RefundAmount,
            ProcessedByUserId = r.ProcessedByUserId,
            HasAnyLastMinuteChange = legs.Any(l => l.HasLastMinuteChange),
            Passengers = r.ReservationPassengerTypes
                .Select(p => new ReservationPassengerBreakdownDto
                {
                    PassengerTypeId = p.PassengerTypeId,
                    Code = p.PassengerType.Code,
                    Name = p.PassengerType.Name,
                    Quantity = p.Quantity
                })
                .ToList(),
            Legs = legs,
            Payments = r.Payments
                .OrderByDescending(p => p.PaymentDate)
                .ThenByDescending(p => p.PaymentId)
                .Select(p => new PaymentDto
                {
                    PaymentId = p.PaymentId,
                    PaymentType = p.PaymentType,
                    Status = p.Status,
                    Amount = p.Amount,
                    CardLast4 = p.CardLast4,
                    CardBrand = p.CardBrand,
                    CardExpiry = p.CardExpiry,
                    IdempotencyKey = p.IdempotencyKey,
                    GatewayTransactionId = p.GatewayTransactionId,
                    FailureReason = p.FailureReason,
                    ParentPaymentId = p.ParentPaymentId,
                    ProcessedByUserId = p.ProcessedByUserId,
                    PaymentDate = p.PaymentDate
                })
                .ToList()
        };
    }

    private async Task<string> GenerateUniqueCodeAsync(string prefix)
    {
        for (var i = 0; i < 20; i++)
        {
            var num = RandomNumberGenerator.GetInt32(100000, 999999);
            var code = $"{prefix}-JT{num}";
            var exists = await _db.Reservations.AnyAsync(r =>
                r.BlockingNumber == code ||
                r.ConfirmationNumber == code ||
                r.CancellationNumber == code);
            if (!exists)
            {
                return code;
            }
        }
        return $"{prefix}-{Guid.NewGuid().ToString("N")[..10].ToUpperInvariant()}";
    }

    private async Task<string> GenerateUniqueTicketNumberAsync()
    {
        for (var i = 0; i < 20; i++)
        {
            var p1 = RandomNumberGenerator.GetInt32(10000, 99999);
            var p2 = RandomNumberGenerator.GetInt32(10000, 99999);
            var ticket = $"176-{p1:D5}{p2:D5}";
            if (!await _db.Reservations.AnyAsync(r => r.TicketNumber == ticket))
            {
                return ticket;
            }
        }
        return $"176-{DateTimeOffset.UtcNow.ToUnixTimeMilliseconds() % 10000000000L:D10}";
    }
}
