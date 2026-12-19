// Administrative and clerk operations service for analytics, schedules, seat inventory,
// passenger manifests, staff booking-on-behalf, users/roles, policies, and promotions.
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Models;
using Ars.Api.Repositories.Interfaces;
using Ars.Api.Services.Interfaces;
using AutoMapper;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

/// <summary>
/// Implements operational dashboards, flight/route CRUD, manifest queries, and business-rule management.
/// </summary>
public class AdminService : IAdminService
{
    private readonly ArsDbContext _db;
    private readonly IReservationRepository _resRepo;
    private readonly IReservationService _resService;
    private readonly IUserRepository _userRepo;
    private readonly IMapper _mapper;
    private readonly PasswordHasher<UserAccount> _hasher = new();

    public AdminService(
        ArsDbContext db,
        IReservationRepository resRepo,
        IReservationService resService,
        IUserRepository userRepo,
        IMapper mapper)
    {
        _db = db;
        _resRepo = resRepo;
        _resService = resService;
        _userRepo = userRepo;
        _mapper = mapper;
    }

    public async Task<AdminDashboardDto> GetDashboardAsync()
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var since24h = DateTime.UtcNow.AddHours(-24);

        var schedules = await _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories)
            .ToListAsync();

        var totalToday = schedules.Count(s => s.FlightDate == today);
        var onTimeCount = schedules.Count(s => s.Status is "Scheduled" or "Departed" or "Arrived");
        var delayedCount = schedules.Count(s => s.Status is "Delayed" or "Cancelled");
        var onTimePct = schedules.Count > 0 ? Math.Round(onTimeCount * 100.0 / schedules.Count, 1) : 100.0;

        var totalSeats = schedules.SelectMany(s => s.SeatInventories).Sum(i => i.TotalSeats);
        var availSeats = schedules.SelectMany(s => s.SeatInventories).Sum(i => i.AvailableSeats);
        var utilPct = totalSeats > 0 ? Math.Round((totalSeats - availSeats) * 100.0 / totalSeats, 1) : 0.0;

        var reservations = await _db.Reservations
            .Include(r => r.ReservationPassengerTypes)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.FlightSchedule).ThenInclude(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(rt => rt.OriginCity)
            .Include(r => r.ReservationLegs).ThenInclude(l => l.SeatInventory).ThenInclude(i => i.FlightSchedule).ThenInclude(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(rt => rt.DestinationCity)
            .ToListAsync();

        var payments = await _db.Payments.ToListAsync();
        decimal NetRevenue(IEnumerable<Payment> list) =>
            list.Where(p => p.PaymentType == "Charge" && (p.Status is "Succeeded" or "Refunded" or "PartiallyRefunded")).Sum(p => p.Amount) -
            list.Where(p => p.PaymentType == "Refund" && p.Status == "Succeeded").Sum(p => p.Amount);

        var routeVolumes = reservations
            .Where(r => r.Status != "Cancelled")
            .SelectMany(r =>
            {
                var pax = r.ReservationPassengerTypes.Sum(p => p.Quantity);
                return r.ReservationLegs.Select(l => new
                {
                    Label = $"{l.SeatInventory.FlightSchedule.Flight.Route.OriginCity.CityName} - {l.SeatInventory.FlightSchedule.Flight.Route.DestinationCity.CityName}",
                    Pax = pax,
                    Fare = l.FareAmount
                });
            })
            .GroupBy(x => x.Label)
            .Select(g => new RouteVolumeDto
            {
                RouteLabel = g.Key,
                PassengerCount = g.Sum(x => x.Pax),
                Revenue = g.Sum(x => x.Fare)
            })
            .OrderByDescending(x => x.PassengerCount)
            .Take(6)
            .ToList();

        var recent = schedules
            .OrderBy(s => s.FlightDate)
            .ThenBy(s => s.ScheduledDeparture)
            .Take(8)
            .Select(MapScheduleAdmin)
            .ToList();

        return new AdminDashboardDto
        {
            TotalFlightsToday = totalToday,
            TotalScheduledFlights = schedules.Count,
            ActiveBookingsCount = reservations.Count(r => r.Status is "Blocked" or "Confirmed"),
            BlockedBookingsCount = reservations.Count(r => r.Status == "Blocked"),
            ConfirmedBookingsCount = reservations.Count(r => r.Status == "Confirmed"),
            TotalRevenue = NetRevenue(payments),
            RevenueLast24Hours = NetRevenue(payments.Where(p => p.PaymentDate >= since24h)),
            OnTimePercentage = onTimePct,
            OnTimeFlightsCount = onTimeCount,
            DelayedOrCancelledCount = delayedCount,
            SeatUtilizationPercentage = utilPct,
            PassengerVolumeByRoute = routeVolumes,
            RecentSchedules = recent
        };
    }

    public async Task<List<CityDto>> GetCitiesAsync()
    {
        var items = await _db.Cities.OrderBy(c => c.CityName).ThenBy(c => c.Region).ToListAsync();
        return _mapper.Map<List<CityDto>>(items);
    }

    public async Task<CityDto> CreateCityAsync(CityDto dto)
    {
        var exists = await _db.Cities.AnyAsync(c =>
            c.CityName == dto.CityName.Trim() &&
            c.Region == dto.Region.Trim() &&
            c.Country == dto.Country.Trim());
        if (exists)
        {
            throw new InvalidOperationException("A city with the same name, region, and country already exists.");
        }

        var city = new City
        {
            CityName = dto.CityName.Trim(),
            Region = dto.Region.Trim(),
            Country = dto.Country.Trim(),
            TimeZone = dto.TimeZone.Trim(),
            Latitude = dto.Latitude,
            Longitude = dto.Longitude
        };
        _db.Cities.Add(city);
        await _db.SaveChangesAsync();
        return _mapper.Map<CityDto>(city);
    }

    public async Task<CityDto> UpdateCityAsync(int id, CityDto dto)
    {
        var city = await _db.Cities.FindAsync(id) ?? throw new KeyNotFoundException("City not found.");
        city.CityName = dto.CityName.Trim();
        city.Region = dto.Region.Trim();
        city.Country = dto.Country.Trim();
        city.TimeZone = dto.TimeZone.Trim();
        city.Latitude = dto.Latitude;
        city.Longitude = dto.Longitude;
        await _db.SaveChangesAsync();
        return _mapper.Map<CityDto>(city);
    }

    public async Task DeleteCityAsync(int id)
    {
        var city = await _db.Cities.FindAsync(id) ?? throw new KeyNotFoundException("City not found.");
        var inUse = await _db.Routes.AnyAsync(r => r.OriginCityId == id || r.DestinationCityId == id);
        if (inUse)
        {
            throw new InvalidOperationException("Cannot delete city because it is referenced by existing routes.");
        }
        _db.Cities.Remove(city);
        await _db.SaveChangesAsync();
    }

    public async Task<List<RouteAdminDto>> GetRoutesAsync()
    {
        var routes = await _db.Routes
            .Include(r => r.OriginCity)
            .Include(r => r.DestinationCity)
            .OrderBy(r => r.OriginCity.CityName)
            .ToListAsync();
        return _mapper.Map<List<RouteAdminDto>>(routes);
    }

    public async Task<RouteAdminDto> CreateRouteAsync(CreateUpdateRouteDto dto)
    {
        if (dto.OriginCityId == dto.DestinationCityId)
        {
            throw new ArgumentException("Origin and destination cities must be different.");
        }
        var exists = await _db.Routes.AnyAsync(r => r.OriginCityId == dto.OriginCityId && r.DestinationCityId == dto.DestinationCityId);
        if (exists)
        {
            throw new InvalidOperationException("Route between these cities already exists.");
        }

        var route = new Models.Route
        {
            OriginCityId = dto.OriginCityId,
            DestinationCityId = dto.DestinationCityId,
            DistanceMiles = dto.DistanceMiles
        };
        _db.Routes.Add(route);
        await _db.SaveChangesAsync();

        var loaded = await _db.Routes.Include(r => r.OriginCity).Include(r => r.DestinationCity).FirstAsync(r => r.RouteId == route.RouteId);
        return _mapper.Map<RouteAdminDto>(loaded);
    }

    public async Task<RouteAdminDto> UpdateRouteAsync(int id, CreateUpdateRouteDto dto)
    {
        if (dto.OriginCityId == dto.DestinationCityId)
        {
            throw new ArgumentException("Origin and destination cities must be different.");
        }
        var route = await _db.Routes.FindAsync(id) ?? throw new KeyNotFoundException("Route not found.");
        route.OriginCityId = dto.OriginCityId;
        route.DestinationCityId = dto.DestinationCityId;
        route.DistanceMiles = dto.DistanceMiles;
        await _db.SaveChangesAsync();

        var loaded = await _db.Routes.Include(r => r.OriginCity).Include(r => r.DestinationCity).FirstAsync(r => r.RouteId == route.RouteId);
        return _mapper.Map<RouteAdminDto>(loaded);
    }

    public async Task DeleteRouteAsync(int id)
    {
        var route = await _db.Routes.FindAsync(id) ?? throw new KeyNotFoundException("Route not found.");
        if (await _db.Flights.AnyAsync(f => f.RouteId == id))
        {
            throw new InvalidOperationException("Cannot delete route with assigned flights.");
        }
        _db.Routes.Remove(route);
        await _db.SaveChangesAsync();
    }

    public async Task<List<FlightAdminDto>> GetFlightsAsync()
    {
        var flights = await _db.Flights
            .Include(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(f => f.Route).ThenInclude(r => r.DestinationCity)
            .OrderBy(f => f.FlightNumber)
            .ToListAsync();
        return _mapper.Map<List<FlightAdminDto>>(flights);
    }

    public async Task<FlightAdminDto> CreateFlightAsync(CreateUpdateFlightDto dto)
    {
        var num = dto.FlightNumber.Trim().ToUpperInvariant();
        if (await _db.Flights.AnyAsync(f => f.FlightNumber.ToUpper() == num))
        {
            throw new InvalidOperationException($"Flight number '{num}' already exists.");
        }
        var flight = new Flight
        {
            RouteId = dto.RouteId,
            FlightNumber = num,
            IsOperational = dto.IsOperational
        };
        _db.Flights.Add(flight);
        await _db.SaveChangesAsync();
        var loaded = await _db.Flights.Include(f => f.Route).ThenInclude(r => r.OriginCity).Include(f => f.Route).ThenInclude(r => r.DestinationCity).FirstAsync(f => f.FlightId == flight.FlightId);
        return _mapper.Map<FlightAdminDto>(loaded);
    }

    public async Task<FlightAdminDto> UpdateFlightAsync(int id, CreateUpdateFlightDto dto)
    {
        var flight = await _db.Flights.FindAsync(id) ?? throw new KeyNotFoundException("Flight not found.");
        flight.RouteId = dto.RouteId;
        flight.FlightNumber = dto.FlightNumber.Trim().ToUpperInvariant();
        flight.IsOperational = dto.IsOperational;
        await _db.SaveChangesAsync();
        var loaded = await _db.Flights.Include(f => f.Route).ThenInclude(r => r.OriginCity).Include(f => f.Route).ThenInclude(r => r.DestinationCity).FirstAsync(f => f.FlightId == flight.FlightId);
        return _mapper.Map<FlightAdminDto>(loaded);
    }

    public async Task DeleteFlightAsync(int id)
    {
        var flight = await _db.Flights.FindAsync(id) ?? throw new KeyNotFoundException("Flight not found.");
        if (await _db.FlightSchedules.AnyAsync(s => s.FlightId == id))
        {
            throw new InvalidOperationException("Cannot delete flight with existing schedules.");
        }
        _db.Flights.Remove(flight);
        await _db.SaveChangesAsync();
    }

    public async Task<List<ScheduleAdminDto>> GetSchedulesAsync(
        string? flightNumber = null,
        string? status = null,
        DateOnly? fromDate = null,
        DateOnly? toDate = null)
    {
        var query = _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(flightNumber))
        {
            var term = flightNumber.Trim().ToLowerInvariant();
            query = query.Where(s => s.Flight.FlightNumber.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            query = query.Where(s => s.Status == status);
        }

        if (fromDate.HasValue)
        {
            query = query.Where(s => s.FlightDate >= fromDate.Value);
        }

        if (toDate.HasValue)
        {
            query = query.Where(s => s.FlightDate <= toDate.Value);
        }

        var list = await query.OrderBy(s => s.FlightDate).ThenBy(s => s.ScheduledDeparture).ToListAsync();
        return list.Select(MapScheduleAdmin).ToList();
    }

    public async Task<ScheduleAdminDto> CreateScheduleAsync(CreateScheduleDto dto)
    {
        if (dto.ScheduledArrival <= dto.ScheduledDeparture)
        {
            throw new ArgumentException("Scheduled arrival must be after scheduled departure.");
        }

        if (await _db.FlightSchedules.AnyAsync(s => s.FlightId == dto.FlightId && s.FlightDate == dto.FlightDate))
        {
            throw new InvalidOperationException("A schedule already exists for this flight on the specified date.");
        }

        var schedule = new FlightSchedule
        {
            FlightId = dto.FlightId,
            FlightDate = dto.FlightDate,
            ScheduledDeparture = DateTime.SpecifyKind(dto.ScheduledDeparture, DateTimeKind.Utc),
            ScheduledArrival = DateTime.SpecifyKind(dto.ScheduledArrival, DateTimeKind.Utc),
            Status = "Scheduled"
        };
        _db.FlightSchedules.Add(schedule);
        await _db.SaveChangesAsync();

        if (dto.AutoGenerateDefaultInventory)
        {
            var cabins = await _db.CabinClasses.ToListAsync();
            var smokings = await _db.SmokingOptions.ToListAsync();
            foreach (var c in cabins)
            {
                foreach (var sm in smokings)
                {
                    var mult = c.Code switch { "FIRST" => 2.4m, "BUSINESS" => 1.5m, _ => 1.0m };
                    var seats = sm.Code == "NONSMOKING" ? (c.Code == "CLUB" ? 24 : 14) : 4;
                    _db.SeatInventories.Add(new SeatInventory
                    {
                        ScheduleId = schedule.ScheduleId,
                        CabinClassId = c.CabinClassId,
                        SmokingOptionId = sm.SmokingOptionId,
                        TotalSeats = seats,
                        AvailableSeats = seats,
                        BaseFare = Math.Round(dto.DefaultClubBaseFare * mult, 2)
                    });
                }
            }
            await _db.SaveChangesAsync();
        }

        var loaded = await _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories)
            .FirstAsync(s => s.ScheduleId == schedule.ScheduleId);
        return MapScheduleAdmin(loaded);
    }

    public async Task<ScheduleAdminDto> UpdateScheduleAsync(int id, UpdateScheduleDto dto)
    {
        if (dto.ScheduledArrival <= dto.ScheduledDeparture)
        {
            throw new ArgumentException("Scheduled arrival must be after scheduled departure.");
        }
        if (dto.CurrentDeparture.HasValue && dto.CurrentArrival.HasValue && dto.CurrentArrival.Value <= dto.CurrentDeparture.Value)
        {
            throw new ArgumentException("Current arrival must be after current departure.");
        }
        if (dto.Status is not ("Scheduled" or "Delayed" or "Cancelled" or "Departed" or "Arrived"))
        {
            throw new ArgumentException("Invalid schedule status.");
        }

        var s = await _db.FlightSchedules
            .Include(x => x.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(x => x.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(x => x.SeatInventories)
            .FirstOrDefaultAsync(x => x.ScheduleId == id)
            ?? throw new KeyNotFoundException("Flight schedule not found.");

        s.ScheduledDeparture = DateTime.SpecifyKind(dto.ScheduledDeparture, DateTimeKind.Utc);
        s.ScheduledArrival = DateTime.SpecifyKind(dto.ScheduledArrival, DateTimeKind.Utc);
        s.CurrentDeparture = dto.CurrentDeparture.HasValue ? DateTime.SpecifyKind(dto.CurrentDeparture.Value, DateTimeKind.Utc) : null;
        s.CurrentArrival = dto.CurrentArrival.HasValue ? DateTime.SpecifyKind(dto.CurrentArrival.Value, DateTimeKind.Utc) : null;
        s.Status = dto.Status;
        await _db.SaveChangesAsync();
        return MapScheduleAdmin(s);
    }

    public async Task DeleteScheduleAsync(int id)
    {
        var s = await _db.FlightSchedules.Include(x => x.SeatInventories).FirstOrDefaultAsync(x => x.ScheduleId == id)
            ?? throw new KeyNotFoundException("Flight schedule not found.");
        var invIds = s.SeatInventories.Select(i => i.InventoryId).ToList();
        if (await _db.ReservationLegs.AnyAsync(l => invIds.Contains(l.InventoryId)))
        {
            throw new InvalidOperationException("Cannot delete schedule because reservations exist on its seat inventories.");
        }
        _db.SeatInventories.RemoveRange(s.SeatInventories);
        _db.FlightSchedules.Remove(s);
        await _db.SaveChangesAsync();
    }

    public async Task<List<SeatTierDto>> GetScheduleInventoriesAsync(int scheduleId)
    {
        var list = await _db.SeatInventories
            .Include(i => i.CabinClass)
            .Include(i => i.SmokingOption)
            .Where(i => i.ScheduleId == scheduleId)
            .OrderBy(i => i.CabinClassId)
            .ThenBy(i => i.SmokingOptionId)
            .ToListAsync();

        return list.Select(i => new SeatTierDto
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
        }).ToList();
    }

    public async Task<SeatTierDto> UpsertScheduleInventoryAsync(int scheduleId, UpsertSeatInventoryDto dto)
    {
        if (dto.AvailableSeats > dto.TotalSeats)
        {
            throw new ArgumentException("Available seats cannot exceed total seats.");
        }

        var existing = await _db.SeatInventories.FirstOrDefaultAsync(i =>
            i.ScheduleId == scheduleId &&
            i.CabinClassId == dto.CabinClassId &&
            i.SmokingOptionId == dto.SmokingOptionId);

        if (existing == null)
        {
            existing = new SeatInventory
            {
                ScheduleId = scheduleId,
                CabinClassId = dto.CabinClassId,
                SmokingOptionId = dto.SmokingOptionId,
                TotalSeats = dto.TotalSeats,
                AvailableSeats = dto.AvailableSeats,
                BaseFare = dto.BaseFare
            };
            _db.SeatInventories.Add(existing);
        }
        else
        {
            existing.TotalSeats = dto.TotalSeats;
            existing.AvailableSeats = dto.AvailableSeats;
            existing.BaseFare = dto.BaseFare;
        }

        await _db.SaveChangesAsync();
        var loaded = await _db.SeatInventories
            .Include(i => i.CabinClass)
            .Include(i => i.SmokingOption)
            .FirstAsync(i => i.InventoryId == existing.InventoryId);

        return new SeatTierDto
        {
            InventoryId = loaded.InventoryId,
            CabinClassId = loaded.CabinClassId,
            CabinClassCode = loaded.CabinClass.Code,
            CabinClassName = loaded.CabinClass.Name,
            SmokingOptionId = loaded.SmokingOptionId,
            SmokingOptionCode = loaded.SmokingOption.Code,
            SmokingOptionName = loaded.SmokingOption.Name,
            TotalSeats = loaded.TotalSeats,
            AvailableSeats = loaded.AvailableSeats,
            BaseFare = loaded.BaseFare
        };
    }

    public async Task<List<ReservationDetailDto>> GetAllReservationsAsync(string? search = null, string? status = null)
    {
        var list = await _resRepo.GetAllWithDetailsAsync(search, status);
        return list.Select(ReservationService.MapReservationDetail).ToList();
    }

    public async Task<SchedulePassengersResponseDto> GetSchedulePassengersAsync(int scheduleId)
    {
        var schedule = await _db.FlightSchedules
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.OriginCity)
            .Include(s => s.Flight).ThenInclude(f => f.Route).ThenInclude(r => r.DestinationCity)
            .Include(s => s.SeatInventories)
            .FirstOrDefaultAsync(s => s.ScheduleId == scheduleId)
            ?? throw new KeyNotFoundException($"Flight schedule {scheduleId} not found.");

        var legs = await _db.ReservationLegs
            .Include(l => l.SeatInventory).ThenInclude(i => i.CabinClass)
            .Include(l => l.SeatInventory).ThenInclude(i => i.SmokingOption)
            .Include(l => l.Reservation).ThenInclude(r => r.Customer).ThenInclude(c => c.UserAccount)
            .Include(l => l.Reservation).ThenInclude(r => r.ReservationPassengerTypes).ThenInclude(pt => pt.PassengerType)
            .Include(l => l.Reservation).ThenInclude(r => r.Payments)
            .Where(l => l.SeatInventory.ScheduleId == scheduleId)
            .OrderByDescending(l => l.Reservation.BookingDate)
            .ToListAsync();

        var passengers = legs.Select(l =>
        {
            var r = l.Reservation;
            var ua = r.Customer.UserAccount;
            var totalPax = r.ReservationPassengerTypes.Sum(p => p.Quantity);
            var breakdown = string.Join(", ", r.ReservationPassengerTypes
                .OrderBy(p => p.PassengerTypeId)
                .Select(p => $"{p.Quantity} {p.PassengerType.Name}"));
            var charges = r.Payments.Where(p => p.PaymentType == "Charge" && (p.Status is "Succeeded" or "Refunded" or "PartiallyRefunded")).Sum(p => p.Amount);
            var refunds = r.Payments.Where(p => p.PaymentType == "Refund" && p.Status == "Succeeded").Sum(p => p.Amount);
            var netPaid = Math.Max(0m, charges - refunds);
            var latestCard = r.Payments.OrderByDescending(p => p.PaymentDate).Select(p => p.CardLast4).FirstOrDefault();
            var paymentStatus = r.Status switch
            {
                "Confirmed" => netPaid > 0m ? "Paid" : "Confirmed",
                "Blocked" => "On Hold (Unpaid)",
                "Expired" => "Expired",
                "Cancelled" => refunds > 0m ? "Refunded" : "Cancelled",
                _ => r.Status
            };

            return new SchedulePassengerDto
            {
                ReservationId = r.ReservationId,
                UserId = r.UserId,
                FullName = $"{ua.FirstName} {ua.LastName}".Trim(),
                Email = ua.Email,
                Phone = ua.Phone,
                Address = r.Customer.Address,
                BookingCode = r.ConfirmationNumber ?? r.BlockingNumber ?? r.CancellationNumber ?? $"#{r.ReservationId}",
                BlockingNumber = r.BlockingNumber,
                ConfirmationNumber = r.ConfirmationNumber,
                TicketNumber = r.TicketNumber,
                ReservationStatus = r.Status,
                TripType = r.TripType,
                Direction = l.Direction,
                CabinClassName = l.SeatInventory.CabinClass.Name,
                SmokingOptionName = l.SeatInventory.SmokingOption.Name,
                PassengerBreakdown = string.IsNullOrWhiteSpace(breakdown) ? $"{totalPax} Passenger(s)" : breakdown,
                TotalPassengers = totalPax,
                LegFareAmount = l.FareAmount,
                TotalAmount = r.TotalAmount,
                PaymentStatus = paymentStatus,
                TotalPaid = netPaid,
                CardLast4 = latestCard,
                BookingDate = r.BookingDate
            };
        }).ToList();

        return new SchedulePassengersResponseDto
        {
            ScheduleId = schedule.ScheduleId,
            FlightNumber = schedule.Flight.FlightNumber,
            RouteLabel = $"{schedule.Flight.Route.OriginCity.CityName} -> {schedule.Flight.Route.DestinationCity.CityName}",
            FlightDate = schedule.FlightDate,
            ScheduledDeparture = schedule.ScheduledDeparture,
            ScheduledArrival = schedule.ScheduledArrival,
            CurrentDeparture = schedule.CurrentDeparture,
            CurrentArrival = schedule.CurrentArrival,
            Status = schedule.Status,
            TotalBookedPassengers = passengers.Where(p => p.ReservationStatus != "Cancelled").Sum(p => p.TotalPassengers),
            TotalAvailableSeats = schedule.SeatInventories.Sum(i => i.AvailableSeats),
            TotalCapacitySeats = schedule.SeatInventories.Sum(i => i.TotalSeats),
            Passengers = passengers
        };
    }

    public async Task<ReservationDetailDto> BookForCustomerAsync(AdminBookForUserDto dto, string? processedByUserId = null)
    {
        var req = new CreateReservationRequestDto
        {
            TripType = dto.TripType,
            OnwardInventoryIds = dto.OnwardInventoryIds,
            ReturnInventoryIds = dto.ReturnInventoryIds,
            Passengers = dto.Passengers,
            PromotionId = dto.PromotionId,
            IdempotencyKey = dto.IdempotencyKey,
            Payment = dto.Payment,
            CardNumber = dto.CardNumber
        };

        return dto.Action.Equals("Block", StringComparison.OrdinalIgnoreCase)
            ? await _resService.BlockReservationAsync(dto.CustomerUserId, req, processedByUserId)
            : await _resService.BuyReservationAsync(dto.CustomerUserId, req, processedByUserId);
    }

    public async Task<List<AdminUserDto>> GetUsersAsync()
    {
        var users = await _userRepo.GetAllUsersWithRolesAsync();
        return users.Select(MapAdminUser).ToList();
    }

    public async Task<AdminUserDto> CreateStaffUserAsync(CreateStaffUserDto dto)
    {
        var userId = dto.UserId.Trim();
        if (await _db.UserAccounts.AnyAsync(u => u.UserId == userId))
        {
            throw new InvalidOperationException($"User ID '{userId}' already exists.");
        }

        var user = new UserAccount
        {
            UserId = userId,
            FirstName = dto.FirstName.Trim(),
            LastName = dto.LastName.Trim(),
            Email = dto.Email.Trim(),
            Phone = dto.Phone.Trim()
        };
        user.PasswordHash = _hasher.HashPassword(user, dto.Password);
        _db.UserAccounts.Add(user);
        await _db.SaveChangesAsync();

        if (dto.IsAdministrator) _db.Administrators.Add(new Administrator { UserId = userId });
        if (dto.IsClerk) _db.Clerks.Add(new Clerk { UserId = userId });
        await _db.SaveChangesAsync();

        var reloaded = await _userRepo.GetUserWithRolesAsync(userId)!;
        return MapAdminUser(reloaded!);
    }

    public async Task<AdminUserDto> UpdateUserRolesAsync(string userId, UpdateUserRolesDto dto)
    {
        var user = await _userRepo.GetUserWithRolesAsync(userId)
            ?? throw new KeyNotFoundException("User not found.");

        if (dto.IsAdministrator && user.Administrator == null)
        {
            _db.Administrators.Add(new Administrator { UserId = userId });
        }
        else if (!dto.IsAdministrator && user.Administrator != null)
        {
            _db.Administrators.Remove(user.Administrator);
        }

        if (dto.IsClerk && user.Clerk == null)
        {
            _db.Clerks.Add(new Clerk { UserId = userId });
        }
        else if (!dto.IsClerk && user.Clerk != null)
        {
            _db.Clerks.Remove(user.Clerk);
        }

        await _db.SaveChangesAsync();
        var reloaded = await _userRepo.GetUserWithRolesAsync(userId)!;
        return MapAdminUser(reloaded!);
    }

    public async Task<List<PricingRuleDto>> GetPricingRulesAsync()
    {
        var list = await _db.PricingRules.OrderBy(r => r.MinDaysBefore).ToListAsync();
        return _mapper.Map<List<PricingRuleDto>>(list);
    }

    public async Task<PricingRuleDto> UpsertPricingRuleAsync(int? id, PricingRuleDto dto)
    {
        if (dto.MaxDaysBefore < dto.MinDaysBefore || dto.PriceMultiplier <= 0)
        {
            throw new ArgumentException("Invalid pricing rule range or multiplier.");
        }
        PricingRule entity;
        if (id.HasValue)
        {
            entity = await _db.PricingRules.FindAsync(id.Value) ?? throw new KeyNotFoundException("Pricing rule not found.");
            entity.MinDaysBefore = dto.MinDaysBefore;
            entity.MaxDaysBefore = dto.MaxDaysBefore;
            entity.PriceMultiplier = dto.PriceMultiplier;
        }
        else
        {
            entity = new PricingRule
            {
                MinDaysBefore = dto.MinDaysBefore,
                MaxDaysBefore = dto.MaxDaysBefore,
                PriceMultiplier = dto.PriceMultiplier
            };
            _db.PricingRules.Add(entity);
        }
        await _db.SaveChangesAsync();
        return _mapper.Map<PricingRuleDto>(entity);
    }

    public async Task DeletePricingRuleAsync(int id)
    {
        var entity = await _db.PricingRules.FindAsync(id) ?? throw new KeyNotFoundException("Pricing rule not found.");
        _db.PricingRules.Remove(entity);
        await _db.SaveChangesAsync();
    }

    public async Task<List<CancellationPolicyDto>> GetCancellationPoliciesAsync()
    {
        var list = await _db.CancellationPolicies.OrderByDescending(c => c.MinDaysBefore).ToListAsync();
        return _mapper.Map<List<CancellationPolicyDto>>(list);
    }

    public async Task<CancellationPolicyDto> UpsertCancellationPolicyAsync(int? id, CancellationPolicyDto dto)
    {
        if (dto.MaxDaysBefore < dto.MinDaysBefore || dto.RefundPercent < 0 || dto.RefundPercent > 100)
        {
            throw new ArgumentException("Invalid cancellation policy range or refund percentage.");
        }
        CancellationPolicy entity;
        if (id.HasValue)
        {
            entity = await _db.CancellationPolicies.FindAsync(id.Value) ?? throw new KeyNotFoundException("Cancellation policy not found.");
            entity.MinDaysBefore = dto.MinDaysBefore;
            entity.MaxDaysBefore = dto.MaxDaysBefore;
            entity.RefundPercent = dto.RefundPercent;
            entity.Description = dto.Description;
        }
        else
        {
            entity = new CancellationPolicy
            {
                MinDaysBefore = dto.MinDaysBefore,
                MaxDaysBefore = dto.MaxDaysBefore,
                RefundPercent = dto.RefundPercent,
                Description = dto.Description
            };
            _db.CancellationPolicies.Add(entity);
        }
        await _db.SaveChangesAsync();
        return _mapper.Map<CancellationPolicyDto>(entity);
    }

    public async Task DeleteCancellationPolicyAsync(int id)
    {
        var entity = await _db.CancellationPolicies.FindAsync(id) ?? throw new KeyNotFoundException("Cancellation policy not found.");
        _db.CancellationPolicies.Remove(entity);
        await _db.SaveChangesAsync();
    }

    public async Task<List<AirlinePolicyDto>> GetAirlinePoliciesAsync()
    {
        var list = await _db.AirlinePolicies.OrderBy(a => a.PolicyKey).ToListAsync();
        return _mapper.Map<List<AirlinePolicyDto>>(list);
    }

    public async Task<AirlinePolicyDto> UpsertAirlinePolicyAsync(AirlinePolicyDto dto)
    {
        var key = dto.PolicyKey.Trim();
        var entity = await _db.AirlinePolicies.FindAsync(key);
        if (entity == null)
        {
            entity = new AirlinePolicy { PolicyKey = key, PolicyValue = dto.PolicyValue.Trim(), Description = dto.Description };
            _db.AirlinePolicies.Add(entity);
        }
        else
        {
            entity.PolicyValue = dto.PolicyValue.Trim();
            entity.Description = dto.Description;
        }
        await _db.SaveChangesAsync();
        return _mapper.Map<AirlinePolicyDto>(entity);
    }

    public async Task<List<PromotionDto>> GetPromotionsAsync()
    {
        var list = await _db.Promotions.OrderByDescending(p => p.StartDate).ToListAsync();
        return _mapper.Map<List<PromotionDto>>(list);
    }

    public async Task<PromotionDto> UpsertPromotionAsync(int? id, PromotionDto dto)
    {
        if (dto.EndDate < dto.StartDate || dto.DiscountPercent < 0 || dto.DiscountPercent > 100)
        {
            throw new ArgumentException("Invalid promotion date range or discount percentage.");
        }
        Promotion entity;
        if (id.HasValue)
        {
            entity = await _db.Promotions.FindAsync(id.Value) ?? throw new KeyNotFoundException("Promotion not found.");
            entity.Description = dto.Description.Trim();
            entity.DiscountPercent = dto.DiscountPercent;
            entity.StartDate = dto.StartDate;
            entity.EndDate = dto.EndDate;
        }
        else
        {
            entity = new Promotion
            {
                Description = dto.Description.Trim(),
                DiscountPercent = dto.DiscountPercent,
                StartDate = dto.StartDate,
                EndDate = dto.EndDate
            };
            _db.Promotions.Add(entity);
        }
        await _db.SaveChangesAsync();
        return _mapper.Map<PromotionDto>(entity);
    }

    public async Task DeletePromotionAsync(int id)
    {
        var entity = await _db.Promotions.FindAsync(id) ?? throw new KeyNotFoundException("Promotion not found.");
        if (await _db.Reservations.AnyAsync(r => r.PromotionId == id))
        {
            throw new InvalidOperationException("Cannot delete promotion because it is referenced by reservations.");
        }
        _db.Promotions.Remove(entity);
        await _db.SaveChangesAsync();
    }

    private static ScheduleAdminDto MapScheduleAdmin(FlightSchedule s)
    {
        return new ScheduleAdminDto
        {
            ScheduleId = s.ScheduleId,
            FlightId = s.FlightId,
            FlightNumber = s.Flight.FlightNumber,
            RouteLabel = $"{s.Flight.Route.OriginCity.CityName} -> {s.Flight.Route.DestinationCity.CityName}",
            FlightDate = s.FlightDate,
            ScheduledDeparture = s.ScheduledDeparture,
            ScheduledArrival = s.ScheduledArrival,
            CurrentDeparture = s.CurrentDeparture,
            CurrentArrival = s.CurrentArrival,
            Status = s.Status,
            TotalAvailableSeats = s.SeatInventories.Sum(i => i.AvailableSeats)
        };
    }

    private static AdminUserDto MapAdminUser(UserAccount u)
    {
        var roles = new List<string>();
        if (u.Customer != null) roles.Add("Customer");
        if (u.Clerk != null) roles.Add("Clerk");
        if (u.Administrator != null) roles.Add("Administrator");

        return new AdminUserDto
        {
            UserId = u.UserId,
            FirstName = u.FirstName,
            LastName = u.LastName,
            Email = u.Email,
            Phone = u.Phone,
            Roles = roles,
            SkyMiles = u.Customer?.SkyMiles,
            Address = u.Customer?.Address
        };
    }
}
