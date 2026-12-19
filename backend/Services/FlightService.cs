// Flight availability search and public schedule lookup orchestration service.
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using AutoMapper;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

/// <summary>
/// Validates search constraints, delegates itinerary graph search, and maps flight schedule details.
/// </summary>
public class FlightService : IFlightService
{
    private readonly ArsDbContext _db;
    private readonly IFlightRepository _flightRepo;
    private readonly IRouteSearchService _routeSearch;
    private readonly IMapper _mapper;

    public FlightService(ArsDbContext db, IFlightRepository flightRepo, IRouteSearchService routeSearch, IMapper mapper)
    {
        _db = db;
        _flightRepo = flightRepo;
        _routeSearch = routeSearch;
        _mapper = mapper;
    }

    public async Task<FlightSearchResponseDto> SearchAvailabilityAsync(FlightSearchRequestDto dto)
    {
        if (dto.OriginCityId == dto.DestinationCityId)
        {
            throw new ArgumentException("Origin city and destination city cannot be the same.");
        }

        if (dto.TripType is not ("OneWay" or "RoundTrip"))
        {
            throw new ArgumentException("TripType must be OneWay or RoundTrip.");
        }

        var validPassengers = dto.Passengers.Where(p => p.Quantity > 0).ToList();
        if (validPassengers.Sum(p => p.Quantity) <= 0)
        {
            throw new ArgumentException("At least one passenger is required.");
        }

        var policies = await _db.AirlinePolicies.ToListAsync();
        var maxAdvanceDays = int.TryParse(
            policies.FirstOrDefault(p => p.PolicyKey == "MaxAdvanceBookingDays")?.PolicyValue,
            out var maxDays) ? maxDays : 365;
        var blockCutoffDays = int.TryParse(
            policies.FirstOrDefault(p => p.PolicyKey == "BlockCutoffDays")?.PolicyValue,
            out var cutoff) ? cutoff : 14;

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var maxDate = today.AddDays(maxAdvanceDays);
        var depEnd = dto.DepartureDateEnd ?? dto.DepartureDate;

        if (dto.DepartureDate < today)
        {
            throw new ArgumentException("Departure date cannot be in the past.");
        }

        if (depEnd < dto.DepartureDate)
        {
            throw new ArgumentException("Departure end date cannot be earlier than departure start date.");
        }

        if (depEnd > maxDate)
        {
            throw new ArgumentException($"Dates further ahead than {maxAdvanceDays} days are not allowed.");
        }

        if (dto.TripType == "RoundTrip")
        {
            if (!dto.ReturnDate.HasValue)
            {
                throw new ArgumentException("Return date is required for round-trip flights.");
            }
            if (dto.ReturnDate.Value < dto.DepartureDate)
            {
                throw new ArgumentException("Return departure date cannot be earlier than onward departure date.");
            }
            var retEnd = dto.ReturnDateEnd ?? dto.ReturnDate.Value;
            if (retEnd < dto.ReturnDate.Value)
            {
                throw new ArgumentException("Return end date cannot be earlier than return start date.");
            }
            if (retEnd > maxDate)
            {
                throw new ArgumentException($"Return dates further ahead than {maxAdvanceDays} days are not allowed.");
            }
        }

        var (onwardOptions, hasDirectOnward) = await _routeSearch.FindItinerariesAsync(
            dto.OriginCityId,
            dto.DestinationCityId,
            dto.CabinClassId,
            dto.SmokingOptionId,
            dto.DepartureDate,
            depEnd,
            validPassengers);

        var returnOptions = new List<ItineraryOptionDto>();
        var hasDirectReturn = false;
        if (dto.TripType == "RoundTrip" && dto.ReturnDate.HasValue)
        {
            var retEnd = dto.ReturnDateEnd ?? dto.ReturnDate.Value;
            (returnOptions, hasDirectReturn) = await _routeSearch.FindItinerariesAsync(
                dto.DestinationCityId,
                dto.OriginCityId,
                dto.CabinClassId,
                dto.SmokingOptionId,
                dto.ReturnDate.Value,
                retEnd,
                validPassengers);
        }

        var cancellationPolicies = await _db.CancellationPolicies.OrderByDescending(c => c.MinDaysBefore).ToListAsync();
        var activePromos = await _db.Promotions
            .Where(p => p.StartDate <= today && p.EndDate >= today)
            .OrderByDescending(p => p.DiscountPercent)
            .ToListAsync();

        return new FlightSearchResponseDto
        {
            HasDirectOnward = hasDirectOnward,
            HasDirectReturn = hasDirectReturn,
            BlockCutoffDays = blockCutoffDays,
            MaxAdvanceBookingDays = maxAdvanceDays,
            OnwardOptions = onwardOptions,
            ReturnOptions = returnOptions,
            CancellationPolicies = _mapper.Map<List<CancellationPolicyDto>>(cancellationPolicies),
            ActivePromotions = _mapper.Map<List<PromotionDto>>(activePromos)
        };
    }

    public async Task<FlightLookupDto> LookupFlightAsync(string flightNumber, DateOnly flightDate)
    {
        if (string.IsNullOrWhiteSpace(flightNumber))
        {
            throw new ArgumentException("Flight number is required.");
        }

        var schedule = await _flightRepo.GetScheduleByFlightNumberAndDateAsync(flightNumber, flightDate)
            ?? throw new KeyNotFoundException($"No schedule found for flight {flightNumber} on {flightDate:yyyy-MM-dd}.");

        return MapScheduleToLookupDto(schedule);
    }

    public async Task<FlightLookupDto> GetScheduleDetailAsync(int scheduleId)
    {
        var schedule = await _flightRepo.GetScheduleWithDetailsAsync(scheduleId)
            ?? throw new KeyNotFoundException($"Flight schedule {scheduleId} not found.");

        return MapScheduleToLookupDto(schedule);
    }

    public async Task<ReferenceDataDto> GetReferenceDataAsync()
    {
        return new ReferenceDataDto
        {
            CabinClasses = _mapper.Map<List<CabinClassDto>>(await _db.CabinClasses.OrderBy(c => c.CabinClassId).ToListAsync()),
            SmokingOptions = _mapper.Map<List<SmokingOptionDto>>(await _db.SmokingOptions.OrderBy(s => s.SmokingOptionId).ToListAsync()),
            PassengerTypes = _mapper.Map<List<PassengerTypeDto>>(await _db.PassengerTypes.OrderBy(p => p.PassengerTypeId).ToListAsync()),
            PricingRules = _mapper.Map<List<PricingRuleDto>>(await _db.PricingRules.OrderBy(r => r.MinDaysBefore).ToListAsync()),
            CancellationPolicies = _mapper.Map<List<CancellationPolicyDto>>(await _db.CancellationPolicies.OrderByDescending(c => c.MinDaysBefore).ToListAsync()),
            AirlinePolicies = _mapper.Map<List<AirlinePolicyDto>>(await _db.AirlinePolicies.OrderBy(a => a.PolicyKey).ToListAsync())
        };
    }

    public async Task<List<PromotionDto>> GetActivePromotionsAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var promos = await _db.Promotions
            .Where(p => p.StartDate <= today && p.EndDate >= today)
            .OrderByDescending(p => p.DiscountPercent)
            .ToListAsync();
        return _mapper.Map<List<PromotionDto>>(promos);
    }

    private static FlightLookupDto MapScheduleToLookupDto(Models.FlightSchedule s)
    {
        var route = s.Flight.Route;
        var origin = route.OriginCity;
        var dest = route.DestinationCity;
        var effDep = s.CurrentDeparture ?? s.ScheduledDeparture;
        var effArr = s.CurrentArrival ?? s.ScheduledArrival;

        return new FlightLookupDto
        {
            ScheduleId = s.ScheduleId,
            FlightNumber = s.Flight.FlightNumber,
            IsOperational = s.Flight.IsOperational,
            FlightDate = s.FlightDate,
            OriginCity = $"{origin.CityName} ({origin.Region}, {origin.Country})",
            DestinationCity = $"{dest.CityName} ({dest.Region}, {dest.Country})",
            OriginTimeZone = origin.TimeZone,
            DestinationTimeZone = dest.TimeZone,
            DistanceMiles = route.DistanceMiles,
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
            HasLastMinuteChange = s.CurrentDeparture.HasValue || s.CurrentArrival.HasValue || s.Status == "Delayed" || s.Status == "Cancelled",
            DurationMinutes = (int)Math.Round((effArr - effDep).TotalMinutes),
            Status = s.Status,
            SeatTiers = s.SeatInventories
                .OrderBy(i => i.CabinClassId)
                .ThenBy(i => i.SmokingOptionId)
                .Select(i => new SeatTierDto
                {
                    InventoryId = i.InventoryId,
                    CabinClassId = i.CabinClassId,
                    CabinClassCode = i.CabinClass.Code,
                    CabinClassName = i.CabinClass.Name,
                    SmokingOptionId = i.SmokingOptionId,
                    SmokingOptionCode = i.SmokingOption.Code,
                    SmokingOptionName = i.SmokingOption.Name,
                    TotalSeats = i.TotalSeats,
                    AvailableSeats = i.AvailableSeats,
                    BaseFare = i.BaseFare
                })
                .ToList()
        };
    }
}
