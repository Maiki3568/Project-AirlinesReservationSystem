// Direct and multi-leg connecting itinerary builder with layover and local timezone projections.
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

/// <summary>
/// Finds direct flights first and falls back to connecting multi-hop itineraries within allowed layover windows.
/// </summary>
public class RouteSearchService : IRouteSearchService
{
    private readonly ArsDbContext _db;
    private readonly IFlightRepository _flightRepo;

    public RouteSearchService(ArsDbContext db, IFlightRepository flightRepo)
    {
        _db = db;
        _flightRepo = flightRepo;
    }

    public async Task<(List<ItineraryOptionDto> Options, bool HasDirect)> FindItinerariesAsync(
        int originCityId,
        int destinationCityId,
        int cabinClassId,
        int smokingOptionId,
        DateOnly startDate,
        DateOnly endDate,
        List<PassengerCountDto> passengers)
    {
        var totalPassengers = passengers.Where(p => p.Quantity > 0).Sum(p => p.Quantity);
        var schedules = await _flightRepo.GetSchedulesByDateRangeAsync(startDate, endDate.AddDays(1));
        var rules = await _db.PricingRules.ToListAsync();
        var passengerTypes = await _db.PassengerTypes.ToListAsync();
        var cutoffPolicy = await _db.AirlinePolicies.FirstOrDefaultAsync(p => p.PolicyKey == "BlockCutoffDays");
        var blockCutoffDays = int.TryParse(cutoffPolicy?.PolicyValue, out var c) ? c : 14;

        var matchingLegs = new List<(FlightSchedule Schedule, SeatInventory Inventory, FlightLegOptionDto Dto)>();
        foreach (var s in schedules)
        {
            var inv = s.SeatInventories.FirstOrDefault(i =>
                i.CabinClassId == cabinClassId &&
                i.SmokingOptionId == smokingOptionId &&
                i.AvailableSeats >= totalPassengers);

            if (inv == null) continue;

            var dto = BuildLegOptionDto(s, inv, passengers, rules, passengerTypes);
            matchingLegs.Add((s, inv, dto));
        }

        var directLegs = matchingLegs
            .Where(x => x.Schedule.Flight.Route.OriginCityId == originCityId &&
                        x.Schedule.Flight.Route.DestinationCityId == destinationCityId &&
                        x.Schedule.FlightDate >= startDate &&
                        x.Schedule.FlightDate <= endDate)
            .ToList();

        var results = new List<ItineraryOptionDto>();
        foreach (var leg in directLegs)
        {
            results.Add(BuildItinerary(new List<FlightLegOptionDto> { leg.Dto }, blockCutoffDays));
        }

        if (results.Count > 0)
        {
            return (results.OrderBy(r => r.Legs[0].ScheduledDepartureUtc).ToList(), true);
        }

        var firstHopCandidates = matchingLegs
            .Where(x => x.Schedule.Flight.Route.OriginCityId == originCityId &&
                        x.Schedule.FlightDate >= startDate &&
                        x.Schedule.FlightDate <= endDate)
            .ToList();

        foreach (var leg1 in firstHopCandidates)
        {
            var midCity1 = leg1.Schedule.Flight.Route.DestinationCityId;
            if (midCity1 == destinationCityId) continue;

            var leg1Arr = leg1.Schedule.CurrentArrival ?? leg1.Schedule.ScheduledArrival;

            var secondHopCandidates = matchingLegs
                .Where(x => x.Schedule.Flight.Route.OriginCityId == midCity1 &&
                            x.Schedule.Flight.Route.DestinationCityId != originCityId)
                .ToList();

            foreach (var leg2 in secondHopCandidates)
            {
                var leg2Dep = leg2.Schedule.CurrentDeparture ?? leg2.Schedule.ScheduledDeparture;
                if (leg2Dep < leg1Arr.AddMinutes(60) || leg2Dep > leg1Arr.AddHours(24))
                {
                    continue;
                }

                if (leg2.Schedule.Flight.Route.DestinationCityId == destinationCityId)
                {
                    results.Add(BuildItinerary(new List<FlightLegOptionDto> { leg1.Dto, leg2.Dto }, blockCutoffDays));
                    continue;
                }

                var midCity2 = leg2.Schedule.Flight.Route.DestinationCityId;
                var leg2Arr = leg2.Schedule.CurrentArrival ?? leg2.Schedule.ScheduledArrival;

                var thirdHopCandidates = matchingLegs
                    .Where(x => x.Schedule.Flight.Route.OriginCityId == midCity2 &&
                                x.Schedule.Flight.Route.DestinationCityId == destinationCityId)
                    .ToList();

                foreach (var leg3 in thirdHopCandidates)
                {
                    var leg3Dep = leg3.Schedule.CurrentDeparture ?? leg3.Schedule.ScheduledDeparture;
                    if (leg3Dep < leg2Arr.AddMinutes(60) || leg3Dep > leg2Arr.AddHours(24))
                    {
                        continue;
                    }

                    results.Add(BuildItinerary(new List<FlightLegOptionDto> { leg1.Dto, leg2.Dto, leg3.Dto }, blockCutoffDays));
                }
            }
        }

        var ordered = results
            .OrderBy(r => r.Legs.Count)
            .ThenBy(r => r.TotalDurationMinutes)
            .ThenBy(r => r.TotalFare)
            .Take(25)
            .ToList();

        return (ordered, false);
    }

    public static FlightLegOptionDto BuildLegOptionDto(
        FlightSchedule s,
        SeatInventory inv,
        List<PassengerCountDto> passengers,
        List<PricingRule> rules,
        List<PassengerType> passengerTypes)
    {
        var route = s.Flight.Route;
        var origin = route.OriginCity;
        var dest = route.DestinationCity;
        var effDep = s.CurrentDeparture ?? s.ScheduledDeparture;
        var effArr = s.CurrentArrival ?? s.ScheduledArrival;
        var hasChange = s.CurrentDeparture.HasValue || s.CurrentArrival.HasValue || s.Status == "Delayed";

        return new FlightLegOptionDto
        {
            InventoryId = inv.InventoryId,
            ScheduleId = s.ScheduleId,
            FlightNumber = s.Flight.FlightNumber,
            FlightDate = s.FlightDate,
            OriginCityName = origin.CityName,
            OriginRegion = origin.Region,
            OriginTimeZone = origin.TimeZone,
            DestinationCityName = dest.CityName,
            DestinationRegion = dest.Region,
            DestinationTimeZone = dest.TimeZone,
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
            DurationMinutes = (int)Math.Round((effArr - effDep).TotalMinutes),
            DistanceMiles = route.DistanceMiles,
            Status = s.Status,
            CabinClassCode = inv.CabinClass.Code,
            CabinClassName = inv.CabinClass.Name,
            SmokingOptionCode = inv.SmokingOption.Code,
            SmokingOptionName = inv.SmokingOption.Name,
            AvailableSeats = inv.AvailableSeats,
            BaseFare = inv.BaseFare,
            ComputedFare = PricingService.ComputeLegFare(inv.BaseFare, s.FlightDate, passengers, rules, passengerTypes)
        };
    }

    private static ItineraryOptionDto BuildItinerary(List<FlightLegOptionDto> legs, int blockCutoffDays)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var firstDep = legs[0].CurrentDepartureUtc ?? legs[0].ScheduledDepartureUtc;
        var lastArr = legs[^1].CurrentArrivalUtc ?? legs[^1].ScheduledArrivalUtc;
        var firstDate = legs[0].FlightDate;
        var canBlock = (firstDate.DayNumber - today.DayNumber) > blockCutoffDays;

        return new ItineraryOptionDto
        {
            ItineraryKey = string.Join("-", legs.Select(l => l.InventoryId)),
            IsTransfer = legs.Count > 1,
            StopoverCities = legs.Count > 1 ? legs.Take(legs.Count - 1).Select(l => l.DestinationCityName).ToList() : new List<string>(),
            TotalDurationMinutes = (int)Math.Round((lastArr - firstDep).TotalMinutes),
            TotalDistanceMiles = legs.Sum(l => l.DistanceMiles),
            MinAvailableSeats = legs.Min(l => l.AvailableSeats),
            TotalFare = Math.Round(legs.Sum(l => l.ComputedFare), 2),
            CanBlock = canBlock,
            ConfirmByDate = canBlock ? firstDate.AddDays(-blockCutoffDays) : null,
            Legs = legs
        };
    }
}
