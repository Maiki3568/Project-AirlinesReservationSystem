// Idempotent database seeder initializing reference tables, policies, cities, routes,
// multi-month flight schedules, seat inventories, demo accounts, and sample bookings.
using Ars.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Ars.Api.Data;

/// <summary>
/// Seeds baseline reference data and repeatable date-range flight rotations without creating duplicates.
/// </summary>
public static class DbSeeder
{
    public static async Task SeedAsync(ArsDbContext db, ILogger? logger = null)
    {
        if (!await db.CabinClasses.AnyAsync())
        {
            db.CabinClasses.AddRange(
                new CabinClass { Code = "FIRST", Name = "First Class" },
                new CabinClass { Code = "BUSINESS", Name = "Business Class" },
                new CabinClass { Code = "CLUB", Name = "Club Class" }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.SmokingOptions.AnyAsync())
        {
            db.SmokingOptions.AddRange(
                new SmokingOption { Code = "SMOKING", Name = "Smoking" },
                new SmokingOption { Code = "NONSMOKING", Name = "Non-smoking" }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.PassengerTypes.AnyAsync())
        {
            db.PassengerTypes.AddRange(
                new PassengerType { Code = "ADULT", Name = "Adult", FareMultiplier = 1.00m },
                new PassengerType { Code = "CHILD", Name = "Child", FareMultiplier = 0.75m },
                new PassengerType { Code = "SENIOR", Name = "Senior citizen", FareMultiplier = 0.90m }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.PricingRules.AnyAsync())
        {
            db.PricingRules.AddRange(
                new PricingRule { MinDaysBefore = 0, MaxDaysBefore = 6, PriceMultiplier = 1.50m },
                new PricingRule { MinDaysBefore = 7, MaxDaysBefore = 13, PriceMultiplier = 1.20m },
                new PricingRule { MinDaysBefore = 14, MaxDaysBefore = 29, PriceMultiplier = 1.00m },
                new PricingRule { MinDaysBefore = 30, MaxDaysBefore = 59, PriceMultiplier = 0.90m },
                new PricingRule { MinDaysBefore = 60, MaxDaysBefore = 365, PriceMultiplier = 0.80m }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.CancellationPolicies.AnyAsync())
        {
            db.CancellationPolicies.AddRange(
                new CancellationPolicy { MinDaysBefore = 30, MaxDaysBefore = 365, RefundPercent = 100m, Description = "30+ days before departure: full refund" },
                new CancellationPolicy { MinDaysBefore = 14, MaxDaysBefore = 29, RefundPercent = 75m, Description = "14-29 days before departure" },
                new CancellationPolicy { MinDaysBefore = 7, MaxDaysBefore = 13, RefundPercent = 50m, Description = "7-13 days before departure" },
                new CancellationPolicy { MinDaysBefore = 0, MaxDaysBefore = 6, RefundPercent = 0m, Description = "Less than 7 days before departure: no refund" }
            );
            await db.SaveChangesAsync();
        }

        var requiredPolicies = new[]
        {
            new AirlinePolicy { PolicyKey = "BlockCutoffDays", PolicyValue = "14", Description = "Blocking not allowed within 2 weeks of departure; final decision due 2 weeks before" },
            new AirlinePolicy { PolicyKey = "ReminderDaysBefore", PolicyValue = "21", Description = "Reminder email 3 weeks before departure" },
            new AirlinePolicy { PolicyKey = "MaxAdvanceBookingDays", PolicyValue = "365", Description = "Calendar hides dates further ahead than this" },
            new AirlinePolicy { PolicyKey = "TaxRatePercent", PolicyValue = "10", Description = "Government taxes and airport fees percentage applied at checkout" },
            new AirlinePolicy { PolicyKey = "HoldDurationMinutes", PolicyValue = "30", Description = "Checkout hold duration in minutes before automatic release" },
            new AirlinePolicy { PolicyKey = "RescheduleFee", PolicyValue = "25", Description = "Standard change fee applied when rescheduling confirmed tickets" }
        };
        var existingPolicyKeys = await db.AirlinePolicies.Select(p => p.PolicyKey).ToListAsync();
        var missingPolicies = requiredPolicies.Where(p => !existingPolicyKeys.Contains(p.PolicyKey)).ToList();
        if (missingPolicies.Count > 0)
        {
            db.AirlinePolicies.AddRange(missingPolicies);
            await db.SaveChangesAsync();
        }

        var seedCities = new[]
        {
            new City { CityName = "New York", Region = "New York", Country = "United States", TimeZone = "Eastern Standard Time", Latitude = 40.712776m, Longitude = -74.005974m },
            new City { CityName = "London", Region = "Greater London", Country = "United Kingdom", TimeZone = "GMT Standard Time", Latitude = 51.507351m, Longitude = -0.127758m },
            new City { CityName = "Sydney", Region = "New South Wales", Country = "Australia", TimeZone = "AUS Eastern Standard Time", Latitude = -33.868820m, Longitude = 151.209290m },
            new City { CityName = "Dubai", Region = "Dubai", Country = "United Arab Emirates", TimeZone = "Arabian Standard Time", Latitude = 25.204849m, Longitude = 55.270782m },
            new City { CityName = "Tokyo", Region = "Kanto", Country = "Japan", TimeZone = "Tokyo Standard Time", Latitude = 35.676192m, Longitude = 139.650311m },
            new City { CityName = "Paris", Region = "Ile-de-France", Country = "France", TimeZone = "Romance Standard Time", Latitude = 48.856613m, Longitude = 2.352222m },
            new City { CityName = "Los Angeles", Region = "California", Country = "United States", TimeZone = "Pacific Standard Time", Latitude = 34.052235m, Longitude = -118.243683m },
            new City { CityName = "Singapore", Region = "Central Singapore", Country = "Singapore", TimeZone = "Singapore Standard Time", Latitude = 1.352083m, Longitude = 103.819839m },
            new City { CityName = "Springfield", Region = "Illinois", Country = "United States", TimeZone = "Central Standard Time", Latitude = 39.781721m, Longitude = -89.650148m },
            new City { CityName = "Springfield", Region = "Missouri", Country = "United States", TimeZone = "Central Standard Time", Latitude = 37.208957m, Longitude = -93.292299m },
            new City { CityName = "Hanoi", Region = "Red River Delta", Country = "Vietnam", TimeZone = "SE Asia Standard Time", Latitude = 21.028511m, Longitude = 105.804817m },
            new City { CityName = "Da Nang", Region = "South Central Coast", Country = "Vietnam", TimeZone = "SE Asia Standard Time", Latitude = 16.054407m, Longitude = 108.202164m },
            new City { CityName = "Ho Chi Minh City", Region = "Southeast", Country = "Vietnam", TimeZone = "SE Asia Standard Time", Latitude = 10.823099m, Longitude = 106.629662m }
        };
        var existingCityKeys = await db.Cities
            .Select(c => new { c.CityName, c.Region, c.Country })
            .ToListAsync();
        var existingCitySet = existingCityKeys
            .Select(c => $"{c.CityName}|{c.Region}|{c.Country}")
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        var missingCities = seedCities
            .Where(c => !existingCitySet.Contains($"{c.CityName}|{c.Region}|{c.Country}"))
            .ToList();
        if (missingCities.Count > 0)
        {
            db.Cities.AddRange(missingCities);
            await db.SaveChangesAsync();
        }

        var cities = await db.Cities.ToListAsync();
        int CityId(string name, string? region = null) =>
            cities.First(c => c.CityName == name && (region == null || c.Region == region)).CityId;

        var nyc = CityId("New York");
        var lhr = CityId("London");
        var syd = CityId("Sydney");
        var dxb = CityId("Dubai");
        var tyo = CityId("Tokyo");
        var par = CityId("Paris");
        var lax = CityId("Los Angeles");
        var sin = CityId("Singapore");
        var spi = CityId("Springfield", "Illinois");
        var han = CityId("Hanoi");
        var dad = CityId("Da Nang");
        var sgn = CityId("Ho Chi Minh City");

        var seedRoutes = new[]
        {
            new Models.Route { OriginCityId = nyc, DestinationCityId = lhr, DistanceMiles = 3459.00m },
            new Models.Route { OriginCityId = lhr, DestinationCityId = nyc, DistanceMiles = 3459.00m },
            new Models.Route { OriginCityId = syd, DestinationCityId = dxb, DistanceMiles = 7481.00m },
            new Models.Route { OriginCityId = dxb, DestinationCityId = syd, DistanceMiles = 7481.00m },
            new Models.Route { OriginCityId = dxb, DestinationCityId = lhr, DistanceMiles = 3414.00m },
            new Models.Route { OriginCityId = lhr, DestinationCityId = dxb, DistanceMiles = 3414.00m },
            new Models.Route { OriginCityId = nyc, DestinationCityId = tyo, DistanceMiles = 6740.00m },
            new Models.Route { OriginCityId = tyo, DestinationCityId = nyc, DistanceMiles = 6740.00m },
            new Models.Route { OriginCityId = dxb, DestinationCityId = par, DistanceMiles = 3260.00m },
            new Models.Route { OriginCityId = par, DestinationCityId = dxb, DistanceMiles = 3260.00m },
            new Models.Route { OriginCityId = lax, DestinationCityId = syd, DistanceMiles = 7488.00m },
            new Models.Route { OriginCityId = syd, DestinationCityId = lax, DistanceMiles = 7488.00m },
            new Models.Route { OriginCityId = nyc, DestinationCityId = lax, DistanceMiles = 2451.00m },
            new Models.Route { OriginCityId = lax, DestinationCityId = nyc, DistanceMiles = 2451.00m },
            new Models.Route { OriginCityId = sin, DestinationCityId = tyo, DistanceMiles = 3304.00m },
            new Models.Route { OriginCityId = tyo, DestinationCityId = sin, DistanceMiles = 3304.00m },
            new Models.Route { OriginCityId = spi, DestinationCityId = nyc, DistanceMiles = 770.00m },
            new Models.Route { OriginCityId = nyc, DestinationCityId = spi, DistanceMiles = 770.00m },
            new Models.Route { OriginCityId = han, DestinationCityId = dad, DistanceMiles = 380.00m },
            new Models.Route { OriginCityId = dad, DestinationCityId = han, DistanceMiles = 380.00m },
            new Models.Route { OriginCityId = dad, DestinationCityId = sgn, DistanceMiles = 375.00m },
            new Models.Route { OriginCityId = sgn, DestinationCityId = dad, DistanceMiles = 375.00m },
            new Models.Route { OriginCityId = sgn, DestinationCityId = sin, DistanceMiles = 680.00m },
            new Models.Route { OriginCityId = sin, DestinationCityId = sgn, DistanceMiles = 680.00m }
        };
        var existingRoutePairs = await db.Routes
            .Select(r => new { r.OriginCityId, r.DestinationCityId })
            .ToListAsync();
        var existingRouteSet = existingRoutePairs
            .Select(r => (r.OriginCityId, r.DestinationCityId))
            .ToHashSet();
        var missingRoutes = seedRoutes
            .Where(r => !existingRouteSet.Contains((r.OriginCityId, r.DestinationCityId)))
            .ToList();
        if (missingRoutes.Count > 0)
        {
            db.Routes.AddRange(missingRoutes);
            await db.SaveChangesAsync();
        }

        var routes = await db.Routes.Include(r => r.OriginCity).Include(r => r.DestinationCity).ToListAsync();
        int RouteId(string from, string to) =>
            routes.First(r => r.OriginCity.CityName == from && r.DestinationCity.CityName == to).RouteId;

        var seedFlights = new[]
        {
            new Flight { RouteId = RouteId("New York", "London"), FlightNumber = "JT-101", IsOperational = true },
            new Flight { RouteId = RouteId("New York", "London"), FlightNumber = "JT-102", IsOperational = true },
            new Flight { RouteId = RouteId("London", "New York"), FlightNumber = "JT-103", IsOperational = true },
            new Flight { RouteId = RouteId("Sydney", "Dubai"), FlightNumber = "JT-201", IsOperational = true },
            new Flight { RouteId = RouteId("Dubai", "Sydney"), FlightNumber = "JT-202", IsOperational = true },
            new Flight { RouteId = RouteId("Dubai", "London"), FlightNumber = "JT-203", IsOperational = true },
            new Flight { RouteId = RouteId("London", "Dubai"), FlightNumber = "JT-204", IsOperational = true },
            new Flight { RouteId = RouteId("New York", "Tokyo"), FlightNumber = "JT-301", IsOperational = true },
            new Flight { RouteId = RouteId("Tokyo", "New York"), FlightNumber = "JT-302", IsOperational = true },
            new Flight { RouteId = RouteId("Dubai", "Paris"), FlightNumber = "JT-315", IsOperational = true },
            new Flight { RouteId = RouteId("Paris", "Dubai"), FlightNumber = "JT-316", IsOperational = true },
            new Flight { RouteId = RouteId("Los Angeles", "Sydney"), FlightNumber = "JT-401", IsOperational = true },
            new Flight { RouteId = RouteId("Sydney", "Los Angeles"), FlightNumber = "JT-402", IsOperational = true },
            new Flight { RouteId = RouteId("New York", "Los Angeles"), FlightNumber = "JT-501", IsOperational = true },
            new Flight { RouteId = RouteId("Los Angeles", "New York"), FlightNumber = "JT-502", IsOperational = true },
            new Flight { RouteId = RouteId("Singapore", "Tokyo"), FlightNumber = "JT-601", IsOperational = true },
            new Flight { RouteId = RouteId("Tokyo", "Singapore"), FlightNumber = "JT-602", IsOperational = true },
            new Flight { RouteId = RouteId("Springfield", "New York"), FlightNumber = "JT-701", IsOperational = true },
            new Flight { RouteId = RouteId("New York", "Springfield"), FlightNumber = "JT-702", IsOperational = true },
            new Flight { RouteId = RouteId("Hanoi", "Da Nang"), FlightNumber = "JT-801", IsOperational = true },
            new Flight { RouteId = RouteId("Da Nang", "Hanoi"), FlightNumber = "JT-802", IsOperational = true },
            new Flight { RouteId = RouteId("Da Nang", "Ho Chi Minh City"), FlightNumber = "JT-803", IsOperational = true },
            new Flight { RouteId = RouteId("Ho Chi Minh City", "Da Nang"), FlightNumber = "JT-804", IsOperational = true },
            new Flight { RouteId = RouteId("Ho Chi Minh City", "Singapore"), FlightNumber = "JT-805", IsOperational = true },
            new Flight { RouteId = RouteId("Singapore", "Ho Chi Minh City"), FlightNumber = "JT-806", IsOperational = true }
        };
        var existingFlightNumbers = await db.Flights.Select(f => f.FlightNumber).ToListAsync();
        var existingFlightSet = existingFlightNumbers.ToHashSet(StringComparer.OrdinalIgnoreCase);
        var missingFlights = seedFlights
            .Where(f => !existingFlightSet.Contains(f.FlightNumber))
            .ToList();
        if (missingFlights.Count > 0)
        {
            db.Flights.AddRange(missingFlights);
            await db.SaveChangesAsync();
        }

        var flights = await db.Flights.Include(f => f.Route).ToListAsync();
        var todayUtc = DateOnly.FromDateTime(DateTime.UtcNow);
        var offsets = new[] { 3, 7, 10, 18, 25, 35, 45 };
        var existingScheduleKeys = await db.FlightSchedules
            .Where(s => s.FlightDate >= todayUtc)
            .Select(s => new { s.FlightId, s.FlightDate })
            .ToListAsync();
        var existingSet = existingScheduleKeys.Select(x => (x.FlightId, x.FlightDate)).ToHashSet();

        var newSchedules = new List<FlightSchedule>();
        foreach (var f in flights)
        {
            var durationMinutes = GetRealisticDurationMinutes(f.FlightNumber, f.Route.DistanceMiles);
            for (var i = 0; i < offsets.Length; i++)
            {
                var d = todayUtc.AddDays(offsets[i]);
                if (existingSet.Contains((f.FlightId, d)))
                {
                    continue;
                }

                var (depHour, depMinute) = GetDepartureTimeForFlight(f.FlightNumber, i);
                var dep = d.ToDateTime(new TimeOnly(depHour, depMinute), DateTimeKind.Utc);
                var arr = dep.AddMinutes(durationMinutes);
                var isDelayedSample = f.FlightNumber == "JT-101" && offsets[i] == 10;
                newSchedules.Add(new FlightSchedule
                {
                    FlightId = f.FlightId,
                    FlightDate = d,
                    ScheduledDeparture = dep,
                    ScheduledArrival = arr,
                    CurrentDeparture = isDelayedSample ? dep.AddMinutes(90) : null,
                    CurrentArrival = isDelayedSample ? arr.AddMinutes(90) : null,
                    Status = isDelayedSample ? "Delayed" : "Scheduled"
                });
            }
        }

        if (newSchedules.Count > 0)
        {
            db.FlightSchedules.AddRange(newSchedules);
            await db.SaveChangesAsync();
            await CreateInventoriesForSchedulesAsync(db, newSchedules, flights);
        }

        await SeedFlightRangeAsync(db, new DateOnly(2026, 11, 1), new DateOnly(2026, 12, 31), logger);
        await SeedExtendedFlightRangeAsync(
            db,
            new DateOnly(2026, 12, 17),
            new DateOnly(2026, 12, 31),
            ["JT-301", "JT-315"],
            logger);
        await SeedExtendedFlightRangeAsync(
            db,
            new DateOnly(2027, 1, 1),
            new DateOnly(2027, 2, 28),
            ["JT-801", "JT-803", "JT-101", "JT-103"],
            logger);

        if (!await db.Promotions.AnyAsync())
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            db.Promotions.AddRange(
                new Promotion
                {
                    Description = "Early Bird Luxury Charter Discount",
                    DiscountPercent = 10.00m,
                    StartDate = today.AddDays(-30),
                    EndDate = today.AddDays(180)
                },
                new Promotion
                {
                    Description = "Jetly SkyMiles Preferred Offer",
                    DiscountPercent = 15.00m,
                    StartDate = today.AddDays(-15),
                    EndDate = today.AddDays(120)
                }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.UserAccounts.AnyAsync())
        {
            var hasher = new PasswordHasher<UserAccount>();

            var adminUser = new UserAccount
            {
                UserId = "admin",
                FirstName = "Marcus",
                LastName = "Vance",
                Email = "admin@jetly.com",
                Phone = "+1-212-555-0100"
            };
            adminUser.PasswordHash = hasher.HashPassword(adminUser, "Admin@123");

            var clerkUser = new UserAccount
            {
                UserId = "clerk1",
                FirstName = "Elena",
                LastName = "Rostova",
                Email = "clerk1@jetly.com",
                Phone = "+1-212-555-0140"
            };
            clerkUser.PasswordHash = hasher.HashPassword(clerkUser, "Clerk@123");

            var alexUser = new UserAccount
            {
                UserId = "alexchen",
                FirstName = "Alexander",
                LastName = "Chen",
                Email = "alex.chen@example.com",
                Phone = "+1-415-555-0192"
            };
            alexUser.PasswordHash = hasher.HashPassword(alexUser, "Customer@123");

            var sarahUser = new UserAccount
            {
                UserId = "sarahj",
                FirstName = "Sarah",
                LastName = "Jenkins",
                Email = "sarah.jenkins@example.com",
                Phone = "+44-20-7946-0921"
            };
            sarahUser.PasswordHash = hasher.HashPassword(sarahUser, "Customer@123");

            db.UserAccounts.AddRange(adminUser, clerkUser, alexUser, sarahUser);
            await db.SaveChangesAsync();

            db.Administrators.Add(new Administrator { UserId = "admin" });
            db.Clerks.Add(new Clerk { UserId = "clerk1" });
            db.Customers.AddRange(
                new Customer
                {
                    UserId = "alexchen",
                    Address = "350 Fifth Avenue, Suite 4200, New York, NY",
                    Sex = "Male",
                    Age = 34,
                    PreferredCardNumber = "**** **** **** 4821",
                    SkyMiles = 12450
                },
                new Customer
                {
                    UserId = "sarahj",
                    Address = "22 Bishopsgate, London EC2N 4BQ, UK",
                    Sex = "Female",
                    Age = 29,
                    PreferredCardNumber = "**** **** **** 8890",
                    SkyMiles = 5200
                }
            );
            await db.SaveChangesAsync();
        }

        if (!await db.Reservations.AnyAsync())
        {
            var adultType = await db.PassengerTypes.FirstAsync(p => p.Code == "ADULT");
            var firstClass = await db.CabinClasses.FirstAsync(c => c.Code == "FIRST");
            var businessClass = await db.CabinClasses.FirstAsync(c => c.Code == "BUSINESS");
            var nonSmoking = await db.SmokingOptions.FirstAsync(s => s.Code == "NONSMOKING");
            var promo = await db.Promotions.FirstOrDefaultAsync();

            var delayedSchedule = await db.FlightSchedules
                .Include(s => s.Flight)
                .FirstOrDefaultAsync(s => s.Flight.FlightNumber == "JT-101" && s.Status == "Delayed");

            var farSchedule = await db.FlightSchedules
                .Include(s => s.Flight)
                .OrderByDescending(s => s.FlightDate)
                .FirstOrDefaultAsync(s => s.Flight.FlightNumber == "JT-102");

            var sarahSchedule = await db.FlightSchedules
                .Include(s => s.Flight)
                .FirstOrDefaultAsync(s => s.Flight.FlightNumber == "JT-315");

            if (delayedSchedule != null && farSchedule != null && sarahSchedule != null)
            {
                var inv1 = await db.SeatInventories.FirstAsync(i =>
                    i.ScheduleId == delayedSchedule.ScheduleId &&
                    i.CabinClassId == firstClass.CabinClassId &&
                    i.SmokingOptionId == nonSmoking.SmokingOptionId);

                var inv2 = await db.SeatInventories.FirstAsync(i =>
                    i.ScheduleId == farSchedule.ScheduleId &&
                    i.CabinClassId == businessClass.CabinClassId &&
                    i.SmokingOptionId == nonSmoking.SmokingOptionId);

                var inv3 = await db.SeatInventories.FirstAsync(i =>
                    i.ScheduleId == sarahSchedule.ScheduleId &&
                    i.CabinClassId == firstClass.CabinClassId &&
                    i.SmokingOptionId == nonSmoking.SmokingOptionId);

                inv1.AvailableSeats -= 1;
                inv2.AvailableSeats -= 2;
                inv3.AvailableSeats -= 1;

                var r1 = new Reservation
                {
                    UserId = "alexchen",
                    PromotionId = promo?.PromotionId,
                    ConfirmationNumber = "CNF-JT88421",
                    TicketNumber = "176-0000088421",
                    Status = "Confirmed",
                    TripType = "OneWay",
                    BookingDate = DateTime.UtcNow.AddDays(-5),
                    TotalAmount = Math.Round(inv1.BaseFare * 1.20m * 0.90m, 2)
                };
                r1.ReservationPassengerTypes.Add(new ReservationPassengerType { PassengerTypeId = adultType.PassengerTypeId, Quantity = 1 });
                r1.ReservationLegs.Add(new ReservationLeg { InventoryId = inv1.InventoryId, LegOrder = 1, Direction = "Onward", FareAmount = Math.Round(inv1.BaseFare * 1.20m, 2) });
                r1.Payments.Add(new Payment { PaymentType = "Charge", Status = "Succeeded", Amount = r1.TotalAmount, CardLast4 = "4821", CardBrand = "Visa", CardExpiry = "12/29", GatewayTransactionId = "TXN-SEED-0001", PaymentDate = DateTime.UtcNow.AddDays(-5) });

                var r2 = new Reservation
                {
                    UserId = "alexchen",
                    BlockingNumber = "BLK-JT90154",
                    Status = "Blocked",
                    TripType = "OneWay",
                    BookingDate = DateTime.UtcNow.AddDays(-2),
                    ConfirmByDate = farSchedule.FlightDate.AddDays(-14),
                    HoldExpiresAtUtc = farSchedule.FlightDate.AddDays(-14).ToDateTime(TimeOnly.MaxValue, DateTimeKind.Utc),
                    TotalAmount = Math.Round(inv2.BaseFare * 0.90m * 2m, 2)
                };
                r2.ReservationPassengerTypes.Add(new ReservationPassengerType { PassengerTypeId = adultType.PassengerTypeId, Quantity = 2 });
                r2.ReservationLegs.Add(new ReservationLeg { InventoryId = inv2.InventoryId, LegOrder = 1, Direction = "Onward", FareAmount = r2.TotalAmount });

                var r3 = new Reservation
                {
                    UserId = "sarahj",
                    ConfirmationNumber = "CNF-JT87903",
                    TicketNumber = "176-0000087903",
                    Status = "Confirmed",
                    TripType = "OneWay",
                    BookingDate = DateTime.UtcNow.AddDays(-1),
                    TotalAmount = Math.Round(inv3.BaseFare, 2)
                };
                r3.ReservationPassengerTypes.Add(new ReservationPassengerType { PassengerTypeId = adultType.PassengerTypeId, Quantity = 1 });
                r3.ReservationLegs.Add(new ReservationLeg { InventoryId = inv3.InventoryId, LegOrder = 1, Direction = "Onward", FareAmount = r3.TotalAmount });
                r3.Payments.Add(new Payment { PaymentType = "Charge", Status = "Succeeded", Amount = r3.TotalAmount, CardLast4 = "8890", CardBrand = "Mastercard", CardExpiry = "11/28", GatewayTransactionId = "TXN-SEED-0002", PaymentDate = DateTime.UtcNow.AddDays(-1) });

                db.Reservations.AddRange(r1, r2, r3);
                await db.SaveChangesAsync();
            }
        }

        logger?.LogInformation(
            "Seed and Data Audit Summary -> Cities: {Cities}, Routes: {Routes}, Flights: {Flights}, UpcomingSchedules: {Schedules}, SeatInventories: {Inventories}, Users: {Users}, Reservations: {Reservations}",
            await db.Cities.CountAsync(),
            await db.Routes.CountAsync(),
            await db.Flights.CountAsync(),
            await db.FlightSchedules.CountAsync(s => s.FlightDate >= todayUtc),
            await db.SeatInventories.CountAsync(),
            await db.UserAccounts.CountAsync(),
            await db.Reservations.CountAsync());
    }

    public static Task SeedFlightRangeAsync(ArsDbContext db, DateOnly startDate, DateOnly endDate, ILogger? logger = null)
    {
        return SeedExtendedFlightRangeAsync(
            db,
            startDate,
            endDate,
            [
                "JT-801",
                "JT-803",
                "JT-805",
                "JT-804",
                "JT-802",
                "JT-806",
                "JT-101",
                "JT-102",
                "JT-103",
                "JT-203",
                "JT-501",
                "JT-601"
            ],
            logger);
    }

    /// <summary>
    /// Seeds schedules and 6-tier seat inventories for the specified flight rotation across a date range.
    /// Re-running skips existing (FlightId, FlightDate) pairs and normalizes stale past Scheduled rows.
    /// </summary>
    public static async Task SeedExtendedFlightRangeAsync(
        ArsDbContext db,
        DateOnly startDate,
        DateOnly endDate,
        string[] flightNumbers,
        ILogger? logger = null)
    {
        if (endDate < startDate || flightNumbers.Length == 0)
        {
            return;
        }

        var nowUtc = DateTime.UtcNow;

        var flights = await db.Flights
            .Include(f => f.Route)
            .Where(f => flightNumbers.Contains(f.FlightNumber))
            .ToListAsync();

        var existingKeys = await db.FlightSchedules
            .Where(s => s.FlightDate >= startDate && s.FlightDate <= endDate)
            .Select(s => new { s.FlightId, s.FlightDate })
            .ToListAsync();
        var existingSet = existingKeys.Select(x => (x.FlightId, x.FlightDate)).ToHashSet();

        var addedSchedules = new List<FlightSchedule>();
        for (var day = startDate; day <= endDate; day = day.AddDays(1))
        {
            foreach (var f in flights)
            {
                if (existingSet.Contains((f.FlightId, day)))
                {
                    continue;
                }

                var (depHour, depMinute) = GetDepartureTimeForFlight(f.FlightNumber, 0);
                var dep = day.ToDateTime(new TimeOnly(depHour, depMinute), DateTimeKind.Utc);
                var durationMinutes = GetRealisticDurationMinutes(f.FlightNumber, f.Route.DistanceMiles);
                var arr = dep.AddMinutes(durationMinutes);

                var status = arr <= nowUtc
                    ? "Arrived"
                    : dep <= nowUtc
                        ? "Departed"
                        : "Scheduled";

                addedSchedules.Add(new FlightSchedule
                {
                    FlightId = f.FlightId,
                    FlightDate = day,
                    ScheduledDeparture = dep,
                    ScheduledArrival = arr,
                    Status = status
                });
            }
        }

        if (addedSchedules.Count > 0)
        {
            db.FlightSchedules.AddRange(addedSchedules);
            await db.SaveChangesAsync();
            await CreateInventoriesForSchedulesAsync(db, addedSchedules, flights);
        }

        var stalePastSchedules = await db.FlightSchedules
            .Where(s => s.Status == "Scheduled" && (s.CurrentDeparture ?? s.ScheduledDeparture) <= nowUtc)
            .ToListAsync();
        if (stalePastSchedules.Count > 0)
        {
            foreach (var s in stalePastSchedules)
            {
                var effArr = s.CurrentArrival ?? s.ScheduledArrival;
                s.Status = effArr <= nowUtc ? "Arrived" : "Departed";
            }
            await db.SaveChangesAsync();
        }

        logger?.LogInformation(
            "SeedFlightRangeAsync ({Start}..{End}) added {Added} schedules, updated {Updated} past statuses.",
            startDate,
            endDate,
            addedSchedules.Count,
            stalePastSchedules.Count);
    }

    private static async Task CreateInventoriesForSchedulesAsync(
        ArsDbContext db,
        List<FlightSchedule> schedules,
        List<Flight> flights)
    {
        var cabins = await db.CabinClasses.ToListAsync();
        var smokings = await db.SmokingOptions.ToListAsync();
        var inventories = new List<SeatInventory>();

        foreach (var s in schedules)
        {
            var flight = flights.First(fl => fl.FlightId == s.FlightId);
            var baseUnit = Math.Max(95m, Math.Round(flight.Route.DistanceMiles * 0.14m, 0));

            foreach (var c in cabins)
            {
                foreach (var sm in smokings)
                {
                    var mult = c.Code switch
                    {
                        "FIRST" => 2.4m,
                        "BUSINESS" => 1.5m,
                        _ => 1.0m
                    };
                    var seats = sm.Code == "NONSMOKING"
                        ? (c.Code == "CLUB" ? 24 : c.Code == "BUSINESS" ? 16 : 8)
                        : (c.Code == "CLUB" ? 6 : 4);
                    inventories.Add(new SeatInventory
                    {
                        ScheduleId = s.ScheduleId,
                        CabinClassId = c.CabinClassId,
                        SmokingOptionId = sm.SmokingOptionId,
                        TotalSeats = seats,
                        AvailableSeats = seats,
                        BaseFare = Math.Round(baseUnit * mult, 2)
                    });
                }
            }
        }

        if (inventories.Count > 0)
        {
            db.SeatInventories.AddRange(inventories);
            await db.SaveChangesAsync();
        }
    }

    private static int GetRealisticDurationMinutes(string flightNumber, decimal distanceMiles)
    {
        return flightNumber switch
        {
            "JT-801" or "JT-802" => 80,
            "JT-803" or "JT-804" => 80,
            "JT-805" or "JT-806" => 125,
            "JT-101" or "JT-102" => 400,
            "JT-103" => 460,
            "JT-203" or "JT-204" => 440,
            "JT-301" or "JT-302" => 780,
            "JT-315" or "JT-316" => 390,
            "JT-501" or "JT-502" => 350,
            "JT-601" or "JT-602" => 405,
            _ => (int)(Math.Max(1.5, Math.Round((double)distanceMiles / 520.0, 1)) * 60)
        };
    }

    private static (int Hour, int Minute) GetDepartureTimeForFlight(string flightNumber, int offsetIndex)
    {
        return flightNumber switch
        {
            "JT-801" => (1, 0),
            "JT-601" => (1, 30),
            "JT-204" => (2, 0),
            "JT-803" => (3, 50),
            "JT-805" => (6, 45),
            "JT-804" => (7, 30),
            "JT-301" => (9, 30),
            "JT-203" => (10, 0),
            "JT-802" => (11, 0),
            "JT-202" => (12, 0),
            "JT-806" => (12, 30),
            "JT-101" => (13, 0),
            "JT-315" => (15, 0),
            "JT-103" => (18, 0),
            "JT-102" => (18, 30),
            "JT-201" => (21, 0),
            "JT-501" => (23, 0),
            _ => (8 + (offsetIndex % 4) * 3, 0)
        };
    }
}
