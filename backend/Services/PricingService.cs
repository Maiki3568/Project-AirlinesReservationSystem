// Server-authoritative fare quoting, advance-purchase multipliers, promotions, and tax calculation.
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using AutoMapper;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

/// <summary>
/// Computes leg fares, promotion discounts, government taxes, estimated SkyMiles, and hold eligibility.
/// </summary>
public class PricingService : IPricingService
{
    private readonly ArsDbContext _db;
    private readonly IFlightRepository _flightRepo;
    private readonly IMapper _mapper;

    public PricingService(ArsDbContext db, IFlightRepository flightRepo, IMapper mapper)
    {
        _db = db;
        _flightRepo = flightRepo;
        _mapper = mapper;
    }

    public async Task<decimal> CalculateLegFareAsync(int inventoryId, List<PassengerCountDto> passengers)
    {
        var inv = await _db.SeatInventories
            .Include(i => i.FlightSchedule)
            .FirstOrDefaultAsync(i => i.InventoryId == inventoryId)
            ?? throw new KeyNotFoundException($"SeatInventory {inventoryId} not found.");

        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();

        return ComputeLegFare(inv.BaseFare, inv.FlightSchedule.FlightDate, passengers, rules, passengerTypes);
    }

    /// <summary>
    /// Builds a server-authoritative fare quote including discounts, taxes, SkyMiles, and hold eligibility.
    /// </summary>
    public async Task<FlightQuoteResponseDto> CalculateQuoteAsync(FlightQuoteRequestDto dto)
    {
        var allIds = dto.OnwardInventoryIds.Concat(dto.ReturnInventoryIds).Distinct().ToList();
        if (allIds.Count == 0)
        {
            throw new ArgumentException("At least one flight leg must be selected.");
        }

        var inventories = await _flightRepo.GetInventoriesByIdsAsync(allIds);
        if (inventories.Count != allIds.Count)
        {
            throw new KeyNotFoundException("One or more selected flight inventories were not found.");
        }

        var validPassengers = dto.Passengers.Where(p => p.Quantity > 0).ToList();
        var totalPassengers = validPassengers.Sum(p => p.Quantity);
        if (totalPassengers <= 0)
        {
            throw new ArgumentException("At least one passenger is required.");
        }

        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();
        var policies = await _db.CancellationPolicies.OrderByDescending(c => c.MinDaysBefore).ToListAsync();
        var airlinePolicies = await _db.AirlinePolicies.ToListAsync();
        var blockCutoffDays = int.TryParse(
            airlinePolicies.FirstOrDefault(p => p.PolicyKey == "BlockCutoffDays")?.PolicyValue,
            out var c) ? c : 14;
        var taxRatePercent = decimal.TryParse(
            airlinePolicies.FirstOrDefault(p => p.PolicyKey == "TaxRatePercent")?.PolicyValue,
            out var t) ? t : 10m;

        decimal subtotal = 0m;
        decimal totalDistanceMiles = 0m;
        DateOnly? earliestFlightDate = null;

        foreach (var id in dto.OnwardInventoryIds.Concat(dto.ReturnInventoryIds))
        {
            var inv = inventories.First(i => i.InventoryId == id);
            subtotal += ComputeLegFare(inv.BaseFare, inv.FlightSchedule.FlightDate, validPassengers, rules, passengerTypes);
            totalDistanceMiles += inv.FlightSchedule.Flight.Route.DistanceMiles;
            if (earliestFlightDate == null || inv.FlightSchedule.FlightDate < earliestFlightDate.Value)
            {
                earliestFlightDate = inv.FlightSchedule.FlightDate;
            }
        }

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        decimal discountPercent = 0m;
        if (dto.PromotionId.HasValue)
        {
            var promo = await _db.Promotions.FirstOrDefaultAsync(p => p.PromotionId == dto.PromotionId.Value)
                ?? throw new KeyNotFoundException("Selected promotion not found.");
            if (promo.StartDate > today || promo.EndDate < today)
            {
                throw new InvalidOperationException("Selected promotion is not active.");
            }
            discountPercent = promo.DiscountPercent;
        }

        var (discountAmount, taxAmount, totalAmount) = ComputeTotals(subtotal, discountPercent, taxRatePercent);

        var daysUntilDeparture = earliestFlightDate!.Value.DayNumber - today.DayNumber;
        var canBlock = daysUntilDeparture > blockCutoffDays;

        return new FlightQuoteResponseDto
        {
            Subtotal = subtotal,
            DiscountPercent = discountPercent,
            DiscountAmount = discountAmount,
            TaxRatePercent = taxRatePercent,
            TaxAmount = taxAmount,
            TotalAmount = totalAmount,
            TotalPassengers = totalPassengers,
            EstimatedSkyMiles = (int)Math.Round(totalDistanceMiles * totalPassengers),
            CanBlock = canBlock,
            ConfirmByDate = canBlock ? earliestFlightDate.Value.AddDays(-blockCutoffDays) : null,
            BlockRestrictionReason = canBlock
                ? null
                : $"Blocking is not allowed within {blockCutoffDays} days of departure. Please proceed to direct payment.",
            CancellationPolicies = _mapper.Map<List<CancellationPolicyDto>>(policies)
        };
    }

    /// <summary>
    /// Applies promotional discount before government taxes using away-from-zero currency rounding.
    /// </summary>
    public static (decimal DiscountAmount, decimal TaxAmount, decimal TotalAmount) ComputeTotals(
        decimal subtotal,
        decimal discountPercent,
        decimal taxRatePercent)
    {
        var discountAmount = Math.Round(subtotal * (discountPercent / 100m), 2, MidpointRounding.AwayFromZero);
        var discounted = Math.Max(0m, subtotal - discountAmount);
        var taxAmount = Math.Round(discounted * (taxRatePercent / 100m), 2, MidpointRounding.AwayFromZero);
        var totalAmount = Math.Round(discounted + taxAmount, 2, MidpointRounding.AwayFromZero);
        return (discountAmount, taxAmount, totalAmount);
    }

    /// <summary>
    /// Multiplies base cabin fare by the advance-purchase rule and weighted passenger-type count.
    /// </summary>
    public static decimal ComputeLegFare(
        decimal baseFare,
        DateOnly flightDate,
        List<PassengerCountDto> passengers,
        List<Models.PricingRule> rules,
        List<Models.PassengerType> passengerTypes)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var daysBefore = Math.Max(0, flightDate.DayNumber - today.DayNumber);

        var rule = rules.FirstOrDefault(r => daysBefore >= r.MinDaysBefore && daysBefore <= r.MaxDaysBefore)
                   ?? rules.OrderByDescending(r => r.MaxDaysBefore).FirstOrDefault();
        var timeMultiplier = rule?.PriceMultiplier ?? 1.00m;

        decimal passengerFactorSum = 0m;
        foreach (var p in passengers.Where(x => x.Quantity > 0))
        {
            var pt = passengerTypes.FirstOrDefault(t => t.PassengerTypeId == p.PassengerTypeId)
                ?? throw new KeyNotFoundException($"PassengerType {p.PassengerTypeId} not found.");
            passengerFactorSum += p.Quantity * pt.FareMultiplier;
        }

        return Math.Round(baseFare * timeMultiplier * passengerFactorSum, 2, MidpointRounding.AwayFromZero);
    }
}
