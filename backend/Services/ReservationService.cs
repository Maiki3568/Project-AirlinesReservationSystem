using System.Security.Cryptography;
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using AutoMapper;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

public class ReservationService : IReservationService
{
    private readonly ArsDbContext _db;
    private readonly IFlightRepository _flightRepo;
    private readonly IReservationRepository _resRepo;
    private readonly IUnitOfWork _uow;
    private readonly IMapper _mapper;

    public ReservationService(
        ArsDbContext db,
        IFlightRepository flightRepo,
        IReservationRepository resRepo,
        IUnitOfWork uow,
        IMapper mapper)
    {
        _db = db;
        _flightRepo = flightRepo;
        _resRepo = resRepo;
        _uow = uow;
        _mapper = mapper;
    }

    public async Task<ReservationDetailDto> BlockReservationAsync(string userId, CreateReservationRequestDto dto)
    {
        return await CreateReservationInternalAsync(userId, dto, isConfirmImmediate: false);
    }

    public async Task<ReservationDetailDto> BuyReservationAsync(string userId, CreateReservationRequestDto dto)
    {
        return await CreateReservationInternalAsync(userId, dto, isConfirmImmediate: true);
    }

    private async Task<ReservationDetailDto> CreateReservationInternalAsync(
        string userId,
        CreateReservationRequestDto dto,
        bool isConfirmImmediate)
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

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();
        var cutoffPolicy = await _db.AirlinePolicies.FirstOrDefaultAsync(p => p.PolicyKey == "BlockCutoffDays");
        var blockCutoffDays = int.TryParse(cutoffPolicy?.PolicyValue, out var c) ? c : 14;

        DateOnly earliestDate = orderedLegEntries.Min(x => x.Inventory.FlightSchedule.FlightDate);
        var daysUntilDeparture = earliestDate.DayNumber - today.DayNumber;
        if (earliestDate < today)
        {
            throw new InvalidOperationException("Cannot book flights in the past.");
        }

        if (!isConfirmImmediate && daysUntilDeparture <= blockCutoffDays)
        {
            throw new InvalidOperationException(
                $"Blocking is not allowed within {blockCutoffDays} days of departure. Please purchase the ticket directly.");
        }

        var legSeatCounts = orderedLegEntries
            .GroupBy(x => x.Inventory.InventoryId)
            .Select(g => (Inventory: g.First().Inventory, Required: g.Count() * totalPassengers));

        foreach (var item in legSeatCounts)
        {
            if (!item.Inventory.FlightSchedule.Flight.IsOperational)
            {
                throw new InvalidOperationException($"Flight {item.Inventory.FlightSchedule.Flight.FlightNumber} is not operational.");
            }
            if (item.Inventory.FlightSchedule.Status == "Cancelled")
            {
                throw new InvalidOperationException($"Flight {item.Inventory.FlightSchedule.Flight.FlightNumber} on {item.Inventory.FlightSchedule.FlightDate:yyyy-MM-dd} has been cancelled.");
            }
            if (item.Inventory.AvailableSeats < item.Required)
            {
                throw new InvalidOperationException($"Not enough available seats on flight {item.Inventory.FlightSchedule.Flight.FlightNumber}.");
            }
            item.Inventory.AvailableSeats -= item.Required;
        }

        decimal subtotal = 0m;
        decimal totalDistanceMiles = 0m;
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
            totalDistanceMiles += entry.Inventory.FlightSchedule.Flight.Route.DistanceMiles;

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

        var totalAmount = Math.Round(subtotal * (1m - discountPercent / 100m), 2);
        var tripMiles = (int)Math.Round(totalDistanceMiles * totalPassengers);

        var reservation = new Reservation
        {
            UserId = userId,
            PromotionId = appliedPromotionId,
            Status = isConfirmImmediate ? "Confirmed" : "Blocked",
            TripType = dto.TripType,
            BookingDate = DateTime.UtcNow,
            ConfirmByDate = isConfirmImmediate ? null : earliestDate.AddDays(-blockCutoffDays),
            TotalAmount = totalAmount
        };

        if (isConfirmImmediate)
        {
            reservation.ConfirmationNumber = await GenerateUniqueCodeAsync("CNF");
        }
        else
        {
            reservation.BlockingNumber = await GenerateUniqueCodeAsync("BLK");
        }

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

        if (isConfirmImmediate)
        {
            if (totalAmount > 0m)
            {
                var last4 = ExtractCardLast4(dto.CardNumber, customer.PreferredCardNumber);
                reservation.Payments.Add(new Payment
                {
                    PaymentType = "Charge",
                    Amount = totalAmount,
                    CardLast4 = last4,
                    PaymentDate = DateTime.UtcNow
                });
            }
            customer.SkyMiles += tripMiles;
        }

        await _db.Reservations.AddAsync(reservation);
        await _uow.SaveChangesAsync();
        await tx.CommitAsync();

        var created = await _resRepo.GetByIdWithDetailsAsync(reservation.ReservationId)
            ?? throw new InvalidOperationException("Failed to reload created reservation.");
        var result = MapReservationDetail(created);
        if (isConfirmImmediate)
        {
            result.SkyMilesChanged = tripMiles;
        }
        return result;
    }

    public async Task<ReservationDetailDto> ConfirmBlockedReservationAsync(
        string userId,
        ConfirmReservationRequestDto dto,
        bool isStaff = false)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(dto.BlockingNumber)
            ?? throw new KeyNotFoundException($"Blocked reservation '{dto.BlockingNumber}' not found.");

        if (!isStaff && !reservation.UserId.Equals(userId, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have access to this reservation.");
        }

        if (reservation.Status != "Blocked")
        {
            throw new InvalidOperationException($"Only Blocked reservations can be confirmed. Current status: {reservation.Status}.");
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        await using var tx = await _uow.BeginTransactionAsync();

        if (reservation.ConfirmByDate.HasValue && today > reservation.ConfirmByDate.Value)
        {
            var totalPassengers = reservation.ReservationPassengerTypes.Sum(p => p.Quantity);
            foreach (var leg in reservation.ReservationLegs)
            {
                leg.SeatInventory.AvailableSeats += totalPassengers;
            }
            reservation.Status = "Cancelled";
            reservation.CancellationNumber = await GenerateUniqueCodeAsync("CXL");
            await _uow.SaveChangesAsync();
            await tx.CommitAsync();
            throw new InvalidOperationException(
                $"Confirmation deadline ({reservation.ConfirmByDate.Value:yyyy-MM-dd}) has passed. The blocked ticket has been automatically cancelled.");
        }

        var totalPax = reservation.ReservationPassengerTypes.Sum(p => p.Quantity);
        var tripMiles = (int)Math.Round(reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPax);

        reservation.Status = "Confirmed";
        reservation.ConfirmationNumber = await GenerateUniqueCodeAsync("CNF");

        if (reservation.TotalAmount > 0m)
        {
            var last4 = ExtractCardLast4(dto.CardNumber, reservation.Customer.PreferredCardNumber);
            reservation.Payments.Add(new Payment
            {
                PaymentType = "Charge",
                Amount = reservation.TotalAmount,
                CardLast4 = last4,
                PaymentDate = DateTime.UtcNow
            });
        }

        reservation.Customer.SkyMiles += tripMiles;

        await _uow.SaveChangesAsync();
        await tx.CommitAsync();

        var updated = await _resRepo.GetByIdWithDetailsAsync(reservation.ReservationId)!;
        var detail = MapReservationDetail(updated!);
        detail.SkyMilesChanged = tripMiles;
        return detail;
    }

    public async Task<ReservationDetailDto> RescheduleReservationAsync(
        string userId,
        RescheduleReservationRequestDto dto,
        bool isStaff = false)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(dto.ConfirmationNumber)
            ?? throw new KeyNotFoundException($"Confirmed reservation '{dto.ConfirmationNumber}' not found.");

        if (!isStaff && !reservation.UserId.Equals(userId, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have access to this reservation.");
        }

        if (reservation.Status != "Confirmed")
        {
            throw new InvalidOperationException("Only confirmed tickets can be rescheduled. Blocked tickets cannot be rescheduled.");
        }

        if (dto.NewOnwardInventoryIds.Count == 0)
        {
            throw new ArgumentException("At least one new onward flight leg must be selected.");
        }

        if (reservation.TripType == "RoundTrip" && dto.NewReturnInventoryIds.Count == 0)
        {
            throw new ArgumentException("New return flight leg(s) must be selected for round-trip rescheduling.");
        }

        var passengers = reservation.ReservationPassengerTypes
            .Select(p => new PassengerCountDto { PassengerTypeId = p.PassengerTypeId, Quantity = p.Quantity })
            .ToList();
        var totalPassengers = passengers.Sum(p => p.Quantity);

        await using var tx = await _uow.BeginTransactionAsync();

        var oldTotal = reservation.TotalAmount;
        var oldMiles = (int)Math.Round(
            reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPassengers);

        foreach (var oldLeg in reservation.ReservationLegs)
        {
            oldLeg.SeatInventory.AvailableSeats += totalPassengers;
        }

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

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        if (orderedNewEntries.Any(x => x.Inventory.FlightSchedule.FlightDate < today))
        {
            throw new InvalidOperationException("Cannot reschedule to flights in the past.");
        }

        var legSeatCounts = orderedNewEntries
            .GroupBy(x => x.Inventory.InventoryId)
            .Select(g => (Inventory: g.First().Inventory, Required: g.Count() * totalPassengers));

        foreach (var item in legSeatCounts)
        {
            if (!item.Inventory.FlightSchedule.Flight.IsOperational || item.Inventory.FlightSchedule.Status == "Cancelled")
            {
                throw new InvalidOperationException($"Flight {item.Inventory.FlightSchedule.Flight.FlightNumber} is unavailable.");
            }
            if (item.Inventory.AvailableSeats < item.Required)
            {
                throw new InvalidOperationException($"Rescheduling to that date is not possible: insufficient seats on {item.Inventory.FlightSchedule.Flight.FlightNumber}.");
            }
            item.Inventory.AvailableSeats -= item.Required;
        }

        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();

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

        decimal discountPercent = reservation.Promotion != null ? reservation.Promotion.DiscountPercent : 0m;
        var newTotal = Math.Round(newSubtotal * (1m - discountPercent / 100m), 2);
        var priceDiff = Math.Round(newTotal - oldTotal, 2);

        _db.ReservationLegs.RemoveRange(reservation.ReservationLegs);
        await _db.SaveChangesAsync();

        foreach (var nl in newLegs)
        {
            await _db.ReservationLegs.AddAsync(nl);
        }

        if (priceDiff != 0m)
        {
            var last4 = ExtractCardLast4(dto.CardNumber, reservation.Customer.PreferredCardNumber);
            reservation.Payments.Add(new Payment
            {
                PaymentType = priceDiff > 0m ? "Charge" : "Refund",
                Amount = Math.Abs(priceDiff),
                CardLast4 = last4,
                PaymentDate = DateTime.UtcNow
            });
        }

        var newMiles = (int)Math.Round(newDistanceMiles * totalPassengers);
        var milesDiff = newMiles - oldMiles;
        reservation.Customer.SkyMiles = Math.Max(0, reservation.Customer.SkyMiles + milesDiff);

        reservation.TotalAmount = newTotal;
        reservation.ConfirmationNumber = await GenerateUniqueCodeAsync("CNF");

        await _uow.SaveChangesAsync();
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

        if (!isStaff && !reservation.UserId.Equals(userId, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have access to this reservation.");
        }

        if (reservation.Status == "Cancelled")
        {
            throw new InvalidOperationException("Reservation is already cancelled.");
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
            refundAmount = Math.Round(reservation.TotalAmount * (refundPercent / 100m), 2);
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
        bool isStaff = false)
    {
        var reservation = await _resRepo.GetByCodeWithDetailsAsync(dto.ReservationCode)
            ?? throw new KeyNotFoundException($"Reservation '{dto.ReservationCode}' not found.");

        if (!isStaff && !reservation.UserId.Equals(userId, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have access to this reservation.");
        }

        if (reservation.Status == "Cancelled")
        {
            throw new InvalidOperationException("Reservation is already cancelled.");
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
            var refundAmount = Math.Round(reservation.TotalAmount * (refundPercent / 100m), 2);
            reservation.RefundAmount = refundAmount;

            if (refundAmount > 0m)
            {
                var last4 = ExtractCardLast4(dto.CardNumber, reservation.Customer.PreferredCardNumber);
                reservation.Payments.Add(new Payment
                {
                    PaymentType = "Refund",
                    Amount = refundAmount,
                    CardLast4 = last4,
                    PaymentDate = DateTime.UtcNow
                });
            }

            milesDeducted = (int)Math.Round(
                reservation.ReservationLegs.Sum(l => l.SeatInventory.FlightSchedule.Flight.Route.DistanceMiles) * totalPax);
            reservation.Customer.SkyMiles = Math.Max(0, reservation.Customer.SkyMiles - milesDeducted);
        }

        reservation.Status = "Cancelled";
        reservation.CancellationNumber = await GenerateUniqueCodeAsync("CXL");

        await _uow.SaveChangesAsync();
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

        if (!isStaff && !reservation.UserId.Equals(userId, StringComparison.OrdinalIgnoreCase))
        {
            throw new UnauthorizedAccessException("You do not have access to this reservation.");
        }

        return MapReservationDetail(reservation);
    }

    public async Task<List<ReservationDetailDto>> GetMyReservationsAsync(string userId, string? status = null)
    {
        var list = await _resRepo.GetByUserIdWithDetailsAsync(userId, status);
        return list.Select(MapReservationDetail).ToList();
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
            Status = r.Status,
            TripType = r.TripType,
            BookingDate = r.BookingDate,
            ConfirmByDate = r.ConfirmByDate,
            ReminderSentAt = r.ReminderSentAt,
            TotalAmount = r.TotalAmount,
            RefundAmount = r.RefundAmount,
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
                .Select(p => new PaymentDto
                {
                    PaymentId = p.PaymentId,
                    PaymentType = p.PaymentType,
                    Amount = p.Amount,
                    CardLast4 = p.CardLast4,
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

    private static string ExtractCardLast4(string? inputCard, string preferredCard)
    {
        var source = string.IsNullOrWhiteSpace(inputCard) ? preferredCard : inputCard;
        var digits = new string(source.Where(char.IsDigit).ToArray());
        if (digits.Length < 4)
        {
            throw new ArgumentException("A valid credit card number (at least 4 digits) is required.");
        }
        return digits[^4..];
    }
}
