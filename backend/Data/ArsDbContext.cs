// Entity Framework Core DbContext defining the ARS schema, constraints, indexes,
// and concurrency tokens matching database/01_schema.sql.
using Ars.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Data;

/// <summary>
/// Provides access to the 20 normalized ARS tables and enforces relational invariants via Fluent API.
/// </summary>
public class ArsDbContext : DbContext
{
    public ArsDbContext(DbContextOptions<ArsDbContext> options) : base(options)
    {
    }

    public DbSet<City> Cities => Set<City>();
    public DbSet<Models.Route> Routes => Set<Models.Route>();
    public DbSet<Flight> Flights => Set<Flight>();
    public DbSet<FlightSchedule> FlightSchedules => Set<FlightSchedule>();
    public DbSet<CabinClass> CabinClasses => Set<CabinClass>();
    public DbSet<SmokingOption> SmokingOptions => Set<SmokingOption>();
    public DbSet<SeatInventory> SeatInventories => Set<SeatInventory>();
    public DbSet<PricingRule> PricingRules => Set<PricingRule>();
    public DbSet<PassengerType> PassengerTypes => Set<PassengerType>();
    public DbSet<CancellationPolicy> CancellationPolicies => Set<CancellationPolicy>();
    public DbSet<AirlinePolicy> AirlinePolicies => Set<AirlinePolicy>();
    public DbSet<Promotion> Promotions => Set<Promotion>();
    public DbSet<UserAccount> UserAccounts => Set<UserAccount>();
    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<Administrator> Administrators => Set<Administrator>();
    public DbSet<Clerk> Clerks => Set<Clerk>();
    public DbSet<Reservation> Reservations => Set<Reservation>();
    public DbSet<ReservationPassengerType> ReservationPassengerTypes => Set<ReservationPassengerType>();
    public DbSet<ReservationLeg> ReservationLegs => Set<ReservationLeg>();
    public DbSet<Payment> Payments => Set<Payment>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<City>(entity =>
        {
            entity.ToTable("City", "dbo", t =>
            {
                t.HasCheckConstraint("CK_City_Lat", "Latitude BETWEEN -90 AND 90");
                t.HasCheckConstraint("CK_City_Lon", "Longitude BETWEEN -180 AND 180");
            });
            entity.HasKey(e => e.CityId).HasName("PK_City");
            entity.Property(e => e.CityName).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Region).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Country).HasMaxLength(100).IsRequired();
            entity.Property(e => e.TimeZone).HasMaxLength(50).IsUnicode(false).IsRequired();
            entity.Property(e => e.Latitude).HasColumnType("decimal(9,6)").IsRequired();
            entity.Property(e => e.Longitude).HasColumnType("decimal(9,6)").IsRequired();
            entity.HasIndex(e => new { e.CityName, e.Region, e.Country }).IsUnique().HasDatabaseName("UQ_City_Name");
        });

        modelBuilder.Entity<Models.Route>(entity =>
        {
            entity.ToTable("Route", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Route_Diff", "OriginCityId <> DestinationCityId");
                t.HasCheckConstraint("CK_Route_Dist", "DistanceMiles > 0");
            });
            entity.HasKey(e => e.RouteId).HasName("PK_Route");
            entity.Property(e => e.DistanceMiles).HasColumnType("decimal(8,2)").IsRequired();
            entity.HasIndex(e => new { e.OriginCityId, e.DestinationCityId }).IsUnique().HasDatabaseName("UQ_Route_Pair");
            entity.HasOne(e => e.OriginCity)
                .WithMany(c => c.OriginRoutes)
                .HasForeignKey(e => e.OriginCityId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Route_Origin");
            entity.HasOne(e => e.DestinationCity)
                .WithMany(c => c.DestinationRoutes)
                .HasForeignKey(e => e.DestinationCityId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Route_Dest");
        });

        modelBuilder.Entity<Flight>(entity =>
        {
            entity.ToTable("Flight", "dbo");
            entity.HasKey(e => e.FlightId).HasName("PK_Flight");
            entity.Property(e => e.FlightNumber).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.IsOperational).HasDefaultValue(true).IsRequired();
            entity.HasIndex(e => e.FlightNumber).IsUnique().HasDatabaseName("UQ_Flight_Number");
            entity.HasOne(e => e.Route)
                .WithMany(r => r.Flights)
                .HasForeignKey(e => e.RouteId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Flight_Route");
        });

        modelBuilder.Entity<FlightSchedule>(entity =>
        {
            entity.ToTable("FlightSchedule", "dbo", t =>
            {
                t.HasCheckConstraint("CK_FS_Sched", "ScheduledArrival > ScheduledDeparture");
                t.HasCheckConstraint("CK_FS_Curr", "CurrentDeparture IS NULL OR CurrentArrival IS NULL OR CurrentArrival > CurrentDeparture");
                t.HasCheckConstraint("CK_FS_Status", "Status IN ('Scheduled','Delayed','Cancelled','Departed','Arrived')");
            });
            entity.HasKey(e => e.ScheduleId).HasName("PK_FlightSchedule");
            entity.Property(e => e.FlightDate).HasColumnType("date").IsRequired();
            entity.Property(e => e.ScheduledDeparture).HasColumnType("datetime2(0)").IsRequired();
            entity.Property(e => e.ScheduledArrival).HasColumnType("datetime2(0)").IsRequired();
            entity.Property(e => e.CurrentDeparture).HasColumnType("datetime2(0)");
            entity.Property(e => e.CurrentArrival).HasColumnType("datetime2(0)");
            entity.Property(e => e.Status).HasMaxLength(15).IsUnicode(false).HasDefaultValue("Scheduled").IsRequired();
            entity.HasIndex(e => new { e.FlightId, e.FlightDate }).IsUnique().HasDatabaseName("UQ_FS_FlightDate");
            entity.HasIndex(e => e.FlightDate).HasDatabaseName("IX_FS_FlightDate");
            entity.HasOne(e => e.Flight)
                .WithMany(f => f.FlightSchedules)
                .HasForeignKey(e => e.FlightId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_FS_Flight");
        });

        modelBuilder.Entity<CabinClass>(entity =>
        {
            entity.ToTable("CabinClass", "dbo");
            entity.HasKey(e => e.CabinClassId).HasName("PK_CabinClass");
            entity.Property(e => e.Code).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.Name).HasMaxLength(50).IsRequired();
            entity.HasIndex(e => e.Code).IsUnique().HasDatabaseName("UQ_CabinClass_Code");
        });

        modelBuilder.Entity<SmokingOption>(entity =>
        {
            entity.ToTable("SmokingOption", "dbo");
            entity.HasKey(e => e.SmokingOptionId).HasName("PK_SmokingOption");
            entity.Property(e => e.Code).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.Name).HasMaxLength(50).IsRequired();
            entity.HasIndex(e => e.Code).IsUnique().HasDatabaseName("UQ_SmokingOption_Code");
        });

        modelBuilder.Entity<SeatInventory>(entity =>
        {
            entity.ToTable("SeatInventory", "dbo", t =>
            {
                t.HasCheckConstraint("CK_SI_Total", "TotalSeats >= 0");
                t.HasCheckConstraint("CK_SI_Avail", "AvailableSeats >= 0 AND AvailableSeats <= TotalSeats");
                t.HasCheckConstraint("CK_SI_Fare", "BaseFare >= 0");
            });
            entity.HasKey(e => e.InventoryId).HasName("PK_SeatInventory");
            entity.Property(e => e.BaseFare).HasColumnType("decimal(10,2)").IsRequired();
            entity.Property(e => e.RowVersion).IsRowVersion().HasColumnName("RowVersion");
            entity.HasIndex(e => new { e.ScheduleId, e.CabinClassId, e.SmokingOptionId }).IsUnique().HasDatabaseName("UQ_SI_Combo");
            entity.HasOne(e => e.FlightSchedule)
                .WithMany(s => s.SeatInventories)
                .HasForeignKey(e => e.ScheduleId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_SI_Schedule");
            entity.HasOne(e => e.CabinClass)
                .WithMany(c => c.SeatInventories)
                .HasForeignKey(e => e.CabinClassId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_SI_Cabin");
            entity.HasOne(e => e.SmokingOption)
                .WithMany(s => s.SeatInventories)
                .HasForeignKey(e => e.SmokingOptionId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_SI_Smoking");
        });

        modelBuilder.Entity<PricingRule>(entity =>
        {
            entity.ToTable("PricingRule", "dbo", t =>
            {
                t.HasCheckConstraint("CK_PR_Range", "MinDaysBefore >= 0 AND MaxDaysBefore >= MinDaysBefore");
                t.HasCheckConstraint("CK_PR_Mult", "PriceMultiplier > 0");
            });
            entity.HasKey(e => e.RuleId).HasName("PK_PricingRule");
            entity.Property(e => e.PriceMultiplier).HasColumnType("decimal(5,2)").IsRequired();
        });

        modelBuilder.Entity<PassengerType>(entity =>
        {
            entity.ToTable("PassengerType", "dbo", t =>
            {
                t.HasCheckConstraint("CK_PT_Mult", "FareMultiplier > 0");
            });
            entity.HasKey(e => e.PassengerTypeId).HasName("PK_PassengerType");
            entity.Property(e => e.Code).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.Name).HasMaxLength(50).IsRequired();
            entity.Property(e => e.FareMultiplier).HasColumnType("decimal(5,2)").IsRequired();
            entity.HasIndex(e => e.Code).IsUnique().HasDatabaseName("UQ_PassengerType_Code");
        });

        modelBuilder.Entity<CancellationPolicy>(entity =>
        {
            entity.ToTable("CancellationPolicy", "dbo", t =>
            {
                t.HasCheckConstraint("CK_CP_Range", "MinDaysBefore >= 0 AND MaxDaysBefore >= MinDaysBefore");
                t.HasCheckConstraint("CK_CP_Percent", "RefundPercent BETWEEN 0 AND 100");
            });
            entity.HasKey(e => e.PolicyId).HasName("PK_CancellationPolicy");
            entity.Property(e => e.RefundPercent).HasColumnType("decimal(5,2)").IsRequired();
            entity.Property(e => e.Description).HasMaxLength(200);
        });

        modelBuilder.Entity<AirlinePolicy>(entity =>
        {
            entity.ToTable("AirlinePolicy", "dbo");
            entity.HasKey(e => e.PolicyKey).HasName("PK_AirlinePolicy");
            entity.Property(e => e.PolicyKey).HasMaxLength(50).IsUnicode(false).IsRequired();
            entity.Property(e => e.PolicyValue).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Description).HasMaxLength(200);
        });

        modelBuilder.Entity<Promotion>(entity =>
        {
            entity.ToTable("Promotion", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Promo_Pct", "DiscountPercent BETWEEN 0 AND 100");
                t.HasCheckConstraint("CK_Promo_Date", "EndDate >= StartDate");
            });
            entity.HasKey(e => e.PromotionId).HasName("PK_Promotion");
            entity.Property(e => e.Description).HasMaxLength(200).IsRequired();
            entity.Property(e => e.DiscountPercent).HasColumnType("decimal(5,2)").IsRequired();
            entity.Property(e => e.StartDate).HasColumnType("date").IsRequired();
            entity.Property(e => e.EndDate).HasColumnType("date").IsRequired();
        });

        modelBuilder.Entity<UserAccount>(entity =>
        {
            entity.ToTable("UserAccount", "dbo");
            entity.HasKey(e => e.UserId).HasName("PK_UserAccount");
            entity.Property(e => e.UserId).HasMaxLength(30).IsUnicode(false).IsRequired();
            entity.Property(e => e.PasswordHash).HasMaxLength(255).IsUnicode(false).IsRequired();
            entity.Property(e => e.FirstName).HasMaxLength(50).IsRequired();
            entity.Property(e => e.LastName).HasMaxLength(50).IsRequired();
            entity.Property(e => e.Email).HasMaxLength(100).IsRequired();
            entity.Property(e => e.Phone).HasMaxLength(20).IsUnicode(false).IsRequired();
        });

        modelBuilder.Entity<Customer>(entity =>
        {
            entity.ToTable("Customer", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Customer_Sex", "Sex IN ('Male','Female','Other')");
                t.HasCheckConstraint("CK_Customer_Age", "Age BETWEEN 1 AND 120");
                t.HasCheckConstraint("CK_Customer_Miles", "SkyMiles >= 0");
            });
            entity.HasKey(e => e.UserId).HasName("PK_Customer");
            entity.Property(e => e.UserId).HasMaxLength(30).IsUnicode(false).IsRequired();
            entity.Property(e => e.Address).HasMaxLength(200).IsRequired();
            entity.Property(e => e.Sex).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.Age).HasColumnType("tinyint").IsRequired();
            entity.Property(e => e.PreferredCardNumber).HasMaxLength(19).IsUnicode(false).IsRequired();
            entity.Property(e => e.SkyMiles).HasDefaultValue(0).IsRequired();
            entity.HasOne(e => e.UserAccount)
                .WithOne(u => u.Customer)
                .HasForeignKey<Customer>(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Customer_User");
        });

        modelBuilder.Entity<Administrator>(entity =>
        {
            entity.ToTable("Administrator", "dbo");
            entity.HasKey(e => e.UserId).HasName("PK_Administrator");
            entity.Property(e => e.UserId).HasMaxLength(30).IsUnicode(false).IsRequired();
            entity.HasOne(e => e.UserAccount)
                .WithOne(u => u.Administrator)
                .HasForeignKey<Administrator>(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Admin_User");
        });

        modelBuilder.Entity<Clerk>(entity =>
        {
            entity.ToTable("Clerk", "dbo");
            entity.HasKey(e => e.UserId).HasName("PK_Clerk");
            entity.Property(e => e.UserId).HasMaxLength(30).IsUnicode(false).IsRequired();
            entity.HasOne(e => e.UserAccount)
                .WithOne(u => u.Clerk)
                .HasForeignKey<Clerk>(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Clerk_User");
        });

        modelBuilder.Entity<Reservation>(entity =>
        {
            entity.ToTable("Reservation", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Res_Status", "Status IN ('Blocked','Confirmed','Cancelled','Expired')");
                t.HasCheckConstraint("CK_Res_Trip", "TripType IN ('OneWay','RoundTrip')");
                t.HasCheckConstraint("CK_Res_Block", "Status <> 'Blocked' OR BlockingNumber IS NOT NULL");
                t.HasCheckConstraint("CK_Res_Conf", "Status <> 'Confirmed' OR ConfirmationNumber IS NOT NULL");
                t.HasCheckConstraint("CK_Res_Total", "TotalAmount >= 0");
                t.HasCheckConstraint("CK_Res_Refund", "RefundAmount IS NULL OR RefundAmount >= 0");
            });
            entity.HasKey(e => e.ReservationId).HasName("PK_Reservation");
            entity.Property(e => e.UserId).HasMaxLength(30).IsUnicode(false).IsRequired();
            entity.Property(e => e.BlockingNumber).HasMaxLength(20).IsUnicode(false);
            entity.Property(e => e.ConfirmationNumber).HasMaxLength(20).IsUnicode(false);
            entity.Property(e => e.CancellationNumber).HasMaxLength(20).IsUnicode(false);
            entity.Property(e => e.TicketNumber).HasMaxLength(25).IsUnicode(false);
            entity.Property(e => e.Status).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.TripType).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.BookingDate).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()").IsRequired();
            entity.Property(e => e.ConfirmByDate).HasColumnType("date");
            entity.Property(e => e.HoldExpiresAtUtc).HasColumnType("datetime2(0)");
            entity.Property(e => e.ReminderSentAt).HasColumnType("datetime2(0)");
            entity.Property(e => e.TotalAmount).HasColumnType("decimal(12,2)").IsRequired();
            entity.Property(e => e.RefundAmount).HasColumnType("decimal(12,2)");
            entity.Property(e => e.ProcessedByUserId).HasMaxLength(30).IsUnicode(false);
            entity.HasIndex(e => e.BlockingNumber).IsUnique().HasFilter("[BlockingNumber] IS NOT NULL").HasDatabaseName("UQ_Res_Blocking");
            entity.HasIndex(e => e.ConfirmationNumber).IsUnique().HasFilter("[ConfirmationNumber] IS NOT NULL").HasDatabaseName("UQ_Res_Confirmation");
            entity.HasIndex(e => e.CancellationNumber).IsUnique().HasFilter("[CancellationNumber] IS NOT NULL").HasDatabaseName("UQ_Res_Cancellation");
            entity.HasIndex(e => e.TicketNumber).IsUnique().HasFilter("[TicketNumber] IS NOT NULL").HasDatabaseName("UQ_Res_Ticket");
            entity.HasIndex(e => e.UserId).HasDatabaseName("IX_Res_User");
            entity.HasOne(e => e.Customer)
                .WithMany(c => c.Reservations)
                .HasForeignKey(e => e.UserId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Res_Customer");
            entity.HasOne(e => e.Promotion)
                .WithMany(p => p.Reservations)
                .HasForeignKey(e => e.PromotionId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Res_Promotion");
            entity.HasOne(e => e.ProcessedByUser)
                .WithMany()
                .HasForeignKey(e => e.ProcessedByUserId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Res_ProcessedBy");
        });

        modelBuilder.Entity<ReservationPassengerType>(entity =>
        {
            entity.ToTable("ReservationPassengerType", "dbo", t =>
            {
                t.HasCheckConstraint("CK_RPT_Qty", "Quantity > 0");
            });
            entity.HasKey(e => new { e.ReservationId, e.PassengerTypeId }).HasName("PK_ResPassengerType");
            entity.HasOne(e => e.Reservation)
                .WithMany(r => r.ReservationPassengerTypes)
                .HasForeignKey(e => e.ReservationId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_RPT_Reservation");
            entity.HasOne(e => e.PassengerType)
                .WithMany(p => p.ReservationPassengerTypes)
                .HasForeignKey(e => e.PassengerTypeId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_RPT_PassengerType");
        });

        modelBuilder.Entity<ReservationLeg>(entity =>
        {
            entity.ToTable("ReservationLeg", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Leg_Dir", "Direction IN ('Onward','Return')");
                t.HasCheckConstraint("CK_Leg_Order", "LegOrder >= 1");
                t.HasCheckConstraint("CK_Leg_Fare", "FareAmount >= 0");
            });
            entity.HasKey(e => e.LegId).HasName("PK_ReservationLeg");
            entity.Property(e => e.LegOrder).HasColumnType("tinyint").IsRequired();
            entity.Property(e => e.Direction).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.FareAmount).HasColumnType("decimal(12,2)").IsRequired();
            entity.HasIndex(e => new { e.ReservationId, e.Direction, e.LegOrder }).IsUnique().HasDatabaseName("UQ_Leg_Order");
            entity.HasIndex(e => e.InventoryId).HasDatabaseName("IX_Leg_Inventory");
            entity.HasOne(e => e.Reservation)
                .WithMany(r => r.ReservationLegs)
                .HasForeignKey(e => e.ReservationId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Leg_Reservation");
            entity.HasOne(e => e.SeatInventory)
                .WithMany(s => s.ReservationLegs)
                .HasForeignKey(e => e.InventoryId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Leg_Inventory");
        });

        modelBuilder.Entity<Payment>(entity =>
        {
            entity.ToTable("Payment", "dbo", t =>
            {
                t.HasCheckConstraint("CK_Pay_Type", "PaymentType IN ('Charge','Refund')");
                t.HasCheckConstraint("CK_Pay_Status", "Status IN ('Pending','Succeeded','Failed','Refunded','PartiallyRefunded')");
                t.HasCheckConstraint("CK_Pay_Amount", "Amount > 0");
            });
            entity.HasKey(e => e.PaymentId).HasName("PK_Payment");
            entity.Property(e => e.PaymentType).HasMaxLength(10).IsUnicode(false).IsRequired();
            entity.Property(e => e.Status).HasMaxLength(20).IsUnicode(false).HasDefaultValue("Succeeded").IsRequired();
            entity.Property(e => e.Amount).HasColumnType("decimal(12,2)").IsRequired();
            entity.Property(e => e.CardLast4).HasColumnType("char(4)").IsRequired();
            entity.Property(e => e.CardBrand).HasMaxLength(20).IsUnicode(false);
            entity.Property(e => e.CardExpiry).HasMaxLength(7).IsUnicode(false);
            entity.Property(e => e.IdempotencyKey).HasMaxLength(64).IsUnicode(false);
            entity.Property(e => e.GatewayTransactionId).HasMaxLength(64).IsUnicode(false);
            entity.Property(e => e.FailureReason).HasMaxLength(255);
            entity.Property(e => e.ProcessedByUserId).HasMaxLength(30).IsUnicode(false);
            entity.Property(e => e.PaymentDate).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()").IsRequired();
            entity.HasIndex(e => e.ReservationId).HasDatabaseName("IX_Pay_Reservation");
            entity.HasIndex(e => e.IdempotencyKey).IsUnique().HasFilter("[IdempotencyKey] IS NOT NULL").HasDatabaseName("UQ_Pay_Idempotency");
            entity.HasOne(e => e.Reservation)
                .WithMany(r => r.Payments)
                .HasForeignKey(e => e.ReservationId)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Pay_Reservation");
            entity.HasOne(e => e.ParentPayment)
                .WithMany()
                .HasForeignKey(e => e.ParentPaymentId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_Pay_Parent");
            entity.HasOne(e => e.ProcessedByUser)
                .WithMany()
                .HasForeignKey(e => e.ProcessedByUserId)
                .OnDelete(DeleteBehavior.NoAction)
                .HasConstraintName("FK_Pay_ProcessedBy");
        });
    }
}
