using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Mappings;
using Ars.Api.Middleware;
using Ars.Api.Models;
using Ars.Api.Repositories;
using Ars.Api.Services;
using AutoMapper;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Xunit;

namespace Ars.Api.Tests;

public class SqliteTestArsDbContext : ArsDbContext
{
    public SqliteTestArsDbContext(DbContextOptions<ArsDbContext> options) : base(options)
    {
    }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.Entity<SeatInventory>(entity =>
        {
            entity.Property(e => e.RowVersion)
                .IsConcurrencyToken()
                .ValueGeneratedNever();
        });
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        foreach (var entry in ChangeTracker.Entries<SeatInventory>())
        {
            if (entry.State is EntityState.Added or EntityState.Modified)
            {
                entry.Entity.RowVersion = Guid.NewGuid().ToByteArray();
            }
        }
        return base.SaveChangesAsync(cancellationToken);
    }
}

public class PaymentBusinessRulesTests : IDisposable
{
    private readonly string _dbFilePath;
    private readonly DbContextOptions<ArsDbContext> _options;
    private readonly IMapper _mapper;

    public PaymentBusinessRulesTests()
    {
        _dbFilePath = Path.Combine(Path.GetTempPath(), $"ars_test_{Guid.NewGuid():N}.db");
        var connStr = $"Data Source={_dbFilePath}";
        _options = new DbContextOptionsBuilder<ArsDbContext>()
            .UseSqlite(connStr)
            .Options;

        var config = new MapperConfiguration(cfg => cfg.AddProfile<MappingProfile>());
        _mapper = config.CreateMapper();

        using var db = CreateContext();
        db.Database.EnsureCreated();
        SeedMinimalTestData(db);
    }

    private SqliteTestArsDbContext CreateContext() => new(_options);

    private ReservationService CreateService(ArsDbContext db)
    {
        var flightRepo = new FlightRepository(db);
        var resRepo = new ReservationRepository(db);
        var uow = new UnitOfWork(db);
        var gateway = new SimulatedPaymentGateway();
        return new ReservationService(db, flightRepo, resRepo, uow, _mapper, gateway);
    }

    private static void SeedMinimalTestData(ArsDbContext db)
    {
        var nyc = new City { CityName = "New York", Region = "NY", Country = "USA", TimeZone = "Eastern Standard Time", Latitude = 40.71m, Longitude = -74.00m };
        var lhr = new City { CityName = "London", Region = "Greater London", Country = "UK", TimeZone = "GMT Standard Time", Latitude = 51.50m, Longitude = -0.12m };
        db.Cities.AddRange(nyc, lhr);
        db.SaveChanges();

        var route = new Models.Route { OriginCityId = nyc.CityId, DestinationCityId = lhr.CityId, DistanceMiles = 3459m };
        db.Routes.Add(route);
        db.SaveChanges();

        var flight = new Flight { RouteId = route.RouteId, FlightNumber = "JT-101", IsOperational = true };
        db.Flights.Add(flight);
        db.SaveChanges();

        var futureDate = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(30));
        var depUtc = futureDate.ToDateTime(new TimeOnly(10, 0), DateTimeKind.Utc);
        var schedule = new FlightSchedule
        {
            FlightId = flight.FlightId,
            FlightDate = futureDate,
            ScheduledDeparture = depUtc,
            ScheduledArrival = depUtc.AddHours(7),
            Status = "Scheduled"
        };
        db.FlightSchedules.Add(schedule);
        db.SaveChanges();

        var cabin = new CabinClass { Code = "CLUB", Name = "Club Class" };
        var nonSmoke = new SmokingOption { Code = "NONSMOKING", Name = "Non-smoking" };
        var adult = new PassengerType { Code = "ADULT", Name = "Adult", FareMultiplier = 1.00m };
        db.CabinClasses.Add(cabin);
        db.SmokingOptions.Add(nonSmoke);
        db.PassengerTypes.Add(adult);
        db.PricingRules.Add(new PricingRule { MinDaysBefore = 0, MaxDaysBefore = 365, PriceMultiplier = 1.00m });
        db.CancellationPolicies.Add(new CancellationPolicy { MinDaysBefore = 0, MaxDaysBefore = 365, RefundPercent = 75m, Description = "Standard 75%" });
        db.AirlinePolicies.AddRange(
            new AirlinePolicy { PolicyKey = "BlockCutoffDays", PolicyValue = "14" },
            new AirlinePolicy { PolicyKey = "TaxRatePercent", PolicyValue = "10" },
            new AirlinePolicy { PolicyKey = "HoldDurationMinutes", PolicyValue = "30" },
            new AirlinePolicy { PolicyKey = "RescheduleFee", PolicyValue = "25" }
        );
        db.SaveChanges();

        db.SeatInventories.Add(new SeatInventory
        {
            ScheduleId = schedule.ScheduleId,
            CabinClassId = cabin.CabinClassId,
            SmokingOptionId = nonSmoke.SmokingOptionId,
            TotalSeats = 10,
            AvailableSeats = 10,
            BaseFare = 400m
        });

        var ua = new UserAccount { UserId = "cust1", PasswordHash = "x", FirstName = "Alex", LastName = "Chen", Email = "alex@example.com", Phone = "123456" };
        var ua2 = new UserAccount { UserId = "cust2", PasswordHash = "x", FirstName = "Sam", LastName = "Lee", Email = "sam@example.com", Phone = "654321" };
        db.UserAccounts.AddRange(ua, ua2);
        db.Customers.AddRange(
            new Customer { UserId = "cust1", Address = "NYC", Sex = "Male", Age = 30, PreferredCardNumber = "", SkyMiles = 0 },
            new Customer { UserId = "cust2", Address = "LAX", Sex = "Female", Age = 28, PreferredCardNumber = "", SkyMiles = 0 }
        );
        db.SaveChanges();
    }

    private static PaymentCardInputDto Card(string num, string expiry = "12/29", string cvv = "123") => new()
    {
        CardholderName = "Alex Chen",
        CardNumber = num,
        CardExpiry = expiry,
        Cvv = cvv
    };

    private static CreateReservationRequestDto CreateRequest(int invId, int adultId, PaymentCardInputDto? payment = null, string? key = null, bool forCheckout = false) => new()
    {
        TripType = "OneWay",
        OnwardInventoryIds = new List<int> { invId },
        ReturnInventoryIds = new List<int>(),
        Passengers = new List<PassengerCountDto> { new() { PassengerTypeId = adultId, Quantity = 1 } },
        ForCheckout = forCheckout,
        IdempotencyKey = key,
        Payment = payment
    };

    [Fact]
    public async Task Block_CreatesHoldWithoutTicketOrSkyMiles()
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var held = await svc.BlockReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId));

        Assert.Equal("Blocked", held.Status);
        Assert.False(string.IsNullOrEmpty(held.BlockingNumber));
        Assert.Null(held.ConfirmationNumber);
        Assert.Null(held.TicketNumber);
        Assert.Empty(held.Payments);
        var cust = await db.Customers.FirstAsync(c => c.UserId == "cust1");
        Assert.Equal(0, cust.SkyMiles);
    }

    [Theory]
    [InlineData("4000000000000002")]
    [InlineData("4000000000009995")]
    [InlineData("4000000000000127")]
    public async Task Pay_WithDeclinedInsufficientOrBadCvv_RecordsFailedPaymentAndKeepsBlocked(string badCard)
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var held = await svc.BlockReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId, forCheckout: true));

        await Assert.ThrowsAsync<PaymentFailedException>(() =>
            svc.PayReservationAsync("cust1", new PayReservationRequestDto
            {
                ReservationCode = held.BlockingNumber!,
                IdempotencyKey = $"key-{badCard}",
                Payment = Card(badCard)
            }));

        await using var checkDb = CreateContext();
        var reloaded = await checkDb.Reservations.Include(r => r.Payments).Include(r => r.Customer)
            .FirstAsync(r => r.ReservationId == held.ReservationId);

        Assert.Equal("Blocked", reloaded.Status);
        Assert.Null(reloaded.TicketNumber);
        Assert.Equal(0, reloaded.Customer.SkyMiles);
        Assert.Single(reloaded.Payments);
        Assert.Equal("Failed", reloaded.Payments.First().Status);
        Assert.False(string.IsNullOrEmpty(reloaded.Payments.First().FailureReason));
    }

    [Fact]
    public async Task Pay_TwiceWithSameIdempotencyKey_CreatesOnlyOneChargeAndOneTicket()
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var held = await svc.BlockReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId, forCheckout: true));
        var payDto = new PayReservationRequestDto
        {
            ReservationCode = held.BlockingNumber!,
            IdempotencyKey = "idem-once-123",
            Payment = Card("4242424242424242")
        };

        var first = await svc.PayReservationAsync("cust1", payDto);
        var second = await svc.PayReservationAsync("cust1", payDto);

        Assert.Equal("Confirmed", first.Status);
        Assert.Equal(first.TicketNumber, second.TicketNumber);
        Assert.Equal(first.ConfirmationNumber, second.ConfirmationNumber);

        await using var checkDb = CreateContext();
        var payments = await checkDb.Payments.Where(p => p.ReservationId == held.ReservationId).ToListAsync();
        var cust = await checkDb.Customers.FirstAsync(c => c.UserId == "cust1");
        Assert.Single(payments);
        Assert.Equal(3459, cust.SkyMiles);
    }

    [Fact]
    public async Task Pay_AfterHoldExpired_RejectsAndMarksExpiredAndReleasesSeats()
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var held = await svc.BlockReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId, forCheckout: true));

        var entity = await db.Reservations.FirstAsync(r => r.ReservationId == held.ReservationId);
        entity.HoldExpiresAtUtc = DateTime.UtcNow.AddMinutes(-5);
        await db.SaveChangesAsync();

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            svc.PayReservationAsync("cust1", new PayReservationRequestDto
            {
                ReservationCode = held.BlockingNumber!,
                IdempotencyKey = "idem-expired-1",
                Payment = Card("4242424242424242")
            }));

        await using var checkDb = CreateContext();
        var reloaded = await checkDb.Reservations.FirstAsync(r => r.ReservationId == held.ReservationId);
        var reloadedInv = await checkDb.SeatInventories.FirstAsync(i => i.InventoryId == inv.InventoryId);
        Assert.Equal("Expired", reloaded.Status);
        Assert.Equal(10, reloadedInv.AvailableSeats);
    }

    [Fact]
    public async Task Cancel_RefundNeverExceedsCollectedAmount_AndLinksParentPayment()
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var bought = await svc.BuyReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId, Card("4242424242424242"), "idem-buy-refund", true));
        var chargePayment = bought.Payments.First(p => p.PaymentType == "Charge");

        var cancelled = await svc.CancelReservationAsync("cust1", new CancelReservationRequestDto
        {
            ReservationCode = bought.ConfirmationNumber!
        });

        var refundPayment = cancelled.Payments.First(p => p.PaymentType == "Refund");
        Assert.Equal("Cancelled", cancelled.Status);
        Assert.Equal(chargePayment.PaymentId, refundPayment.ParentPaymentId);
        Assert.True(refundPayment.Amount <= chargePayment.Amount);
        Assert.Equal(0, (await db.Customers.FirstAsync(c => c.UserId == "cust1")).SkyMiles);
    }

    [Fact]
    public async Task ConcurrentBooking_LastSeat_OnlyOneSucceeds()
    {
        int invId;
        int adultId;
        await using (var setupDb = CreateContext())
        {
            var inv = await setupDb.SeatInventories.FirstAsync();
            inv.AvailableSeats = 1;
            await setupDb.SaveChangesAsync();
            invId = inv.InventoryId;
            adultId = (await setupDb.PassengerTypes.FirstAsync()).PassengerTypeId;
        }

        await using var db1 = CreateContext();
        await using var db2 = CreateContext();
        var svc1 = CreateService(db1);
        var svc2 = CreateService(db2);

        var r1 = svc1.BlockReservationAsync("cust1", CreateRequest(invId, adultId, forCheckout: true));
        var r2 = svc2.BlockReservationAsync("cust2", CreateRequest(invId, adultId, forCheckout: true));

        var results = await Task.WhenAll(
            r1.ContinueWith(t => (Ok: t.IsCompletedSuccessfully, Err: t.Exception?.GetBaseException())),
            r2.ContinueWith(t => (Ok: t.IsCompletedSuccessfully, Err: t.Exception?.GetBaseException()))
        );

        Assert.Equal(1, results.Count(x => x.Ok));
        Assert.Equal(1, results.Count(x => !x.Ok));

        await using var verifyDb = CreateContext();
        var finalInv = await verifyDb.SeatInventories.FirstAsync(i => i.InventoryId == invId);
        Assert.Equal(0, finalInv.AvailableSeats);
    }

    [Fact]
    public async Task Pay_RecomputesAmountOnServer_IgnoringClientTampering()
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var held = await svc.BlockReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId, forCheckout: true));
        var row = await db.Reservations.FirstAsync(r => r.ReservationId == held.ReservationId);
        row.TotalAmount = 1.00m;
        await db.SaveChangesAsync();

        var paid = await svc.PayReservationAsync("cust1", new PayReservationRequestDto
        {
            ReservationCode = held.BlockingNumber!,
            IdempotencyKey = "idem-tamper-check",
            Payment = Card("4242424242424242")
        });

        Assert.Equal(440.00m, paid.TotalAmount);
        Assert.Equal(440.00m, paid.Payments.First().Amount);
    }

    [Fact]
    public async Task Confirm_DirectShortcutWithoutValidPayment_IsRejected()
    {
        await using var db = CreateContext();
        var inv = await db.SeatInventories.FirstAsync();
        var adult = await db.PassengerTypes.FirstAsync();
        var svc = CreateService(db);

        var held = await svc.BlockReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            svc.ConfirmBlockedReservationAsync("cust1", new ConfirmReservationRequestDto
            {
                BlockingNumber = held.BlockingNumber!,
                IdempotencyKey = "idem-bypass-1",
                Payment = null
            }));

        await Assert.ThrowsAsync<ArgumentException>(() =>
            svc.BuyReservationAsync("cust1", CreateRequest(inv.InventoryId, adult.PassengerTypeId, payment: null, key: "idem-bypass-2", forCheckout: true)));
    }

    public void Dispose()
    {
        SqliteConnection.ClearAllPools();
        if (File.Exists(_dbFilePath))
        {
            try { File.Delete(_dbFilePath); } catch { }
        }
    }
}
