using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Ars.Api.Migrations
{
    public partial class InitialCreate : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.EnsureSchema(
                name: "dbo");

            migrationBuilder.CreateTable(
                name: "AirlinePolicy",
                schema: "dbo",
                columns: table => new
                {
                    PolicyKey = table.Column<string>(type: "varchar(50)", unicode: false, maxLength: 50, nullable: false),
                    PolicyValue = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Description = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AirlinePolicy", x => x.PolicyKey);
                });

            migrationBuilder.CreateTable(
                name: "CabinClass",
                schema: "dbo",
                columns: table => new
                {
                    CabinClassId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Code = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CabinClass", x => x.CabinClassId);
                });

            migrationBuilder.CreateTable(
                name: "CancellationPolicy",
                schema: "dbo",
                columns: table => new
                {
                    PolicyId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MinDaysBefore = table.Column<int>(type: "int", nullable: false),
                    MaxDaysBefore = table.Column<int>(type: "int", nullable: false),
                    RefundPercent = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    Description = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_CancellationPolicy", x => x.PolicyId);
                    table.CheckConstraint("CK_CP_Percent", "RefundPercent BETWEEN 0 AND 100");
                    table.CheckConstraint("CK_CP_Range", "MinDaysBefore >= 0 AND MaxDaysBefore >= MinDaysBefore");
                });

            migrationBuilder.CreateTable(
                name: "City",
                schema: "dbo",
                columns: table => new
                {
                    CityId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    CityName = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Region = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Country = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    TimeZone = table.Column<string>(type: "varchar(50)", unicode: false, maxLength: 50, nullable: false),
                    Latitude = table.Column<decimal>(type: "decimal(9,6)", nullable: false),
                    Longitude = table.Column<decimal>(type: "decimal(9,6)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_City", x => x.CityId);
                    table.CheckConstraint("CK_City_Lat", "Latitude BETWEEN -90 AND 90");
                    table.CheckConstraint("CK_City_Lon", "Longitude BETWEEN -180 AND 180");
                });

            migrationBuilder.CreateTable(
                name: "PassengerType",
                schema: "dbo",
                columns: table => new
                {
                    PassengerTypeId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Code = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    FareMultiplier = table.Column<decimal>(type: "decimal(5,2)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PassengerType", x => x.PassengerTypeId);
                    table.CheckConstraint("CK_PT_Mult", "FareMultiplier > 0");
                });

            migrationBuilder.CreateTable(
                name: "PricingRule",
                schema: "dbo",
                columns: table => new
                {
                    RuleId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    MinDaysBefore = table.Column<int>(type: "int", nullable: false),
                    MaxDaysBefore = table.Column<int>(type: "int", nullable: false),
                    PriceMultiplier = table.Column<decimal>(type: "decimal(5,2)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_PricingRule", x => x.RuleId);
                    table.CheckConstraint("CK_PR_Mult", "PriceMultiplier > 0");
                    table.CheckConstraint("CK_PR_Range", "MinDaysBefore >= 0 AND MaxDaysBefore >= MinDaysBefore");
                });

            migrationBuilder.CreateTable(
                name: "Promotion",
                schema: "dbo",
                columns: table => new
                {
                    PromotionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Description = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    DiscountPercent = table.Column<decimal>(type: "decimal(5,2)", nullable: false),
                    StartDate = table.Column<DateOnly>(type: "date", nullable: false),
                    EndDate = table.Column<DateOnly>(type: "date", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Promotion", x => x.PromotionId);
                    table.CheckConstraint("CK_Promo_Date", "EndDate >= StartDate");
                    table.CheckConstraint("CK_Promo_Pct", "DiscountPercent BETWEEN 0 AND 100");
                });

            migrationBuilder.CreateTable(
                name: "SmokingOption",
                schema: "dbo",
                columns: table => new
                {
                    SmokingOptionId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    Code = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Name = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SmokingOption", x => x.SmokingOptionId);
                });

            migrationBuilder.CreateTable(
                name: "UserAccount",
                schema: "dbo",
                columns: table => new
                {
                    UserId = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false),
                    PasswordHash = table.Column<string>(type: "varchar(255)", unicode: false, maxLength: 255, nullable: false),
                    FirstName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    LastName = table.Column<string>(type: "nvarchar(50)", maxLength: 50, nullable: false),
                    Email = table.Column<string>(type: "nvarchar(100)", maxLength: 100, nullable: false),
                    Phone = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_UserAccount", x => x.UserId);
                });

            migrationBuilder.CreateTable(
                name: "Route",
                schema: "dbo",
                columns: table => new
                {
                    RouteId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    OriginCityId = table.Column<int>(type: "int", nullable: false),
                    DestinationCityId = table.Column<int>(type: "int", nullable: false),
                    DistanceMiles = table.Column<decimal>(type: "decimal(8,2)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Route", x => x.RouteId);
                    table.CheckConstraint("CK_Route_Diff", "OriginCityId <> DestinationCityId");
                    table.CheckConstraint("CK_Route_Dist", "DistanceMiles > 0");
                    table.ForeignKey(
                        name: "FK_Route_Dest",
                        column: x => x.DestinationCityId,
                        principalSchema: "dbo",
                        principalTable: "City",
                        principalColumn: "CityId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Route_Origin",
                        column: x => x.OriginCityId,
                        principalSchema: "dbo",
                        principalTable: "City",
                        principalColumn: "CityId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Administrator",
                schema: "dbo",
                columns: table => new
                {
                    UserId = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Administrator", x => x.UserId);
                    table.ForeignKey(
                        name: "FK_Admin_User",
                        column: x => x.UserId,
                        principalSchema: "dbo",
                        principalTable: "UserAccount",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Clerk",
                schema: "dbo",
                columns: table => new
                {
                    UserId = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Clerk", x => x.UserId);
                    table.ForeignKey(
                        name: "FK_Clerk_User",
                        column: x => x.UserId,
                        principalSchema: "dbo",
                        principalTable: "UserAccount",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Customer",
                schema: "dbo",
                columns: table => new
                {
                    UserId = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false),
                    Address = table.Column<string>(type: "nvarchar(200)", maxLength: 200, nullable: false),
                    Sex = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Age = table.Column<byte>(type: "tinyint", nullable: false),
                    PreferredCardNumber = table.Column<string>(type: "varchar(19)", unicode: false, maxLength: 19, nullable: false),
                    SkyMiles = table.Column<int>(type: "int", nullable: false, defaultValue: 0)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Customer", x => x.UserId);
                    table.CheckConstraint("CK_Customer_Age", "Age BETWEEN 1 AND 120");
                    table.CheckConstraint("CK_Customer_Miles", "SkyMiles >= 0");
                    table.CheckConstraint("CK_Customer_Sex", "Sex IN ('Male','Female','Other')");
                    table.ForeignKey(
                        name: "FK_Customer_User",
                        column: x => x.UserId,
                        principalSchema: "dbo",
                        principalTable: "UserAccount",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Flight",
                schema: "dbo",
                columns: table => new
                {
                    FlightId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    RouteId = table.Column<int>(type: "int", nullable: false),
                    FlightNumber = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    IsOperational = table.Column<bool>(type: "bit", nullable: false, defaultValue: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Flight", x => x.FlightId);
                    table.ForeignKey(
                        name: "FK_Flight_Route",
                        column: x => x.RouteId,
                        principalSchema: "dbo",
                        principalTable: "Route",
                        principalColumn: "RouteId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Reservation",
                schema: "dbo",
                columns: table => new
                {
                    ReservationId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    UserId = table.Column<string>(type: "varchar(30)", unicode: false, maxLength: 30, nullable: false),
                    PromotionId = table.Column<int>(type: "int", nullable: true),
                    BlockingNumber = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: true),
                    ConfirmationNumber = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: true),
                    CancellationNumber = table.Column<string>(type: "varchar(20)", unicode: false, maxLength: 20, nullable: true),
                    Status = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    TripType = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    BookingDate = table.Column<DateTime>(type: "datetime2(0)", nullable: false, defaultValueSql: "SYSUTCDATETIME()"),
                    ConfirmByDate = table.Column<DateOnly>(type: "date", nullable: true),
                    ReminderSentAt = table.Column<DateTime>(type: "datetime2(0)", nullable: true),
                    TotalAmount = table.Column<decimal>(type: "decimal(12,2)", nullable: false),
                    RefundAmount = table.Column<decimal>(type: "decimal(12,2)", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Reservation", x => x.ReservationId);
                    table.CheckConstraint("CK_Res_Block", "Status <> 'Blocked' OR BlockingNumber IS NOT NULL");
                    table.CheckConstraint("CK_Res_Conf", "Status <> 'Confirmed' OR ConfirmationNumber IS NOT NULL");
                    table.CheckConstraint("CK_Res_Refund", "RefundAmount IS NULL OR RefundAmount >= 0");
                    table.CheckConstraint("CK_Res_Status", "Status IN ('Blocked','Confirmed','Cancelled')");
                    table.CheckConstraint("CK_Res_Total", "TotalAmount >= 0");
                    table.CheckConstraint("CK_Res_Trip", "TripType IN ('OneWay','RoundTrip')");
                    table.ForeignKey(
                        name: "FK_Res_Customer",
                        column: x => x.UserId,
                        principalSchema: "dbo",
                        principalTable: "Customer",
                        principalColumn: "UserId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Res_Promotion",
                        column: x => x.PromotionId,
                        principalSchema: "dbo",
                        principalTable: "Promotion",
                        principalColumn: "PromotionId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "FlightSchedule",
                schema: "dbo",
                columns: table => new
                {
                    ScheduleId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    FlightId = table.Column<int>(type: "int", nullable: false),
                    FlightDate = table.Column<DateOnly>(type: "date", nullable: false),
                    ScheduledDeparture = table.Column<DateTime>(type: "datetime2(0)", nullable: false),
                    ScheduledArrival = table.Column<DateTime>(type: "datetime2(0)", nullable: false),
                    CurrentDeparture = table.Column<DateTime>(type: "datetime2(0)", nullable: true),
                    CurrentArrival = table.Column<DateTime>(type: "datetime2(0)", nullable: true),
                    Status = table.Column<string>(type: "varchar(15)", unicode: false, maxLength: 15, nullable: false, defaultValue: "Scheduled")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_FlightSchedule", x => x.ScheduleId);
                    table.CheckConstraint("CK_FS_Curr", "CurrentDeparture IS NULL OR CurrentArrival IS NULL OR CurrentArrival > CurrentDeparture");
                    table.CheckConstraint("CK_FS_Sched", "ScheduledArrival > ScheduledDeparture");
                    table.CheckConstraint("CK_FS_Status", "Status IN ('Scheduled','Delayed','Cancelled','Departed','Arrived')");
                    table.ForeignKey(
                        name: "FK_FS_Flight",
                        column: x => x.FlightId,
                        principalSchema: "dbo",
                        principalTable: "Flight",
                        principalColumn: "FlightId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "Payment",
                schema: "dbo",
                columns: table => new
                {
                    PaymentId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ReservationId = table.Column<int>(type: "int", nullable: false),
                    PaymentType = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    Amount = table.Column<decimal>(type: "decimal(12,2)", nullable: false),
                    CardLast4 = table.Column<string>(type: "char(4)", nullable: false),
                    PaymentDate = table.Column<DateTime>(type: "datetime2(0)", nullable: false, defaultValueSql: "SYSUTCDATETIME()")
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Payment", x => x.PaymentId);
                    table.CheckConstraint("CK_Pay_Amount", "Amount > 0");
                    table.CheckConstraint("CK_Pay_Type", "PaymentType IN ('Charge','Refund')");
                    table.ForeignKey(
                        name: "FK_Pay_Reservation",
                        column: x => x.ReservationId,
                        principalSchema: "dbo",
                        principalTable: "Reservation",
                        principalColumn: "ReservationId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ReservationPassengerType",
                schema: "dbo",
                columns: table => new
                {
                    ReservationId = table.Column<int>(type: "int", nullable: false),
                    PassengerTypeId = table.Column<int>(type: "int", nullable: false),
                    Quantity = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ResPassengerType", x => new { x.ReservationId, x.PassengerTypeId });
                    table.CheckConstraint("CK_RPT_Qty", "Quantity > 0");
                    table.ForeignKey(
                        name: "FK_RPT_PassengerType",
                        column: x => x.PassengerTypeId,
                        principalSchema: "dbo",
                        principalTable: "PassengerType",
                        principalColumn: "PassengerTypeId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_RPT_Reservation",
                        column: x => x.ReservationId,
                        principalSchema: "dbo",
                        principalTable: "Reservation",
                        principalColumn: "ReservationId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "SeatInventory",
                schema: "dbo",
                columns: table => new
                {
                    InventoryId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ScheduleId = table.Column<int>(type: "int", nullable: false),
                    CabinClassId = table.Column<int>(type: "int", nullable: false),
                    SmokingOptionId = table.Column<int>(type: "int", nullable: false),
                    TotalSeats = table.Column<int>(type: "int", nullable: false),
                    AvailableSeats = table.Column<int>(type: "int", nullable: false),
                    BaseFare = table.Column<decimal>(type: "decimal(10,2)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_SeatInventory", x => x.InventoryId);
                    table.CheckConstraint("CK_SI_Avail", "AvailableSeats >= 0 AND AvailableSeats <= TotalSeats");
                    table.CheckConstraint("CK_SI_Fare", "BaseFare >= 0");
                    table.CheckConstraint("CK_SI_Total", "TotalSeats >= 0");
                    table.ForeignKey(
                        name: "FK_SI_Cabin",
                        column: x => x.CabinClassId,
                        principalSchema: "dbo",
                        principalTable: "CabinClass",
                        principalColumn: "CabinClassId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SI_Schedule",
                        column: x => x.ScheduleId,
                        principalSchema: "dbo",
                        principalTable: "FlightSchedule",
                        principalColumn: "ScheduleId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_SI_Smoking",
                        column: x => x.SmokingOptionId,
                        principalSchema: "dbo",
                        principalTable: "SmokingOption",
                        principalColumn: "SmokingOptionId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "ReservationLeg",
                schema: "dbo",
                columns: table => new
                {
                    LegId = table.Column<int>(type: "int", nullable: false)
                        .Annotation("SqlServer:Identity", "1, 1"),
                    ReservationId = table.Column<int>(type: "int", nullable: false),
                    InventoryId = table.Column<int>(type: "int", nullable: false),
                    LegOrder = table.Column<byte>(type: "tinyint", nullable: false),
                    Direction = table.Column<string>(type: "varchar(10)", unicode: false, maxLength: 10, nullable: false),
                    FareAmount = table.Column<decimal>(type: "decimal(12,2)", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ReservationLeg", x => x.LegId);
                    table.CheckConstraint("CK_Leg_Dir", "Direction IN ('Onward','Return')");
                    table.CheckConstraint("CK_Leg_Fare", "FareAmount >= 0");
                    table.CheckConstraint("CK_Leg_Order", "LegOrder >= 1");
                    table.ForeignKey(
                        name: "FK_Leg_Inventory",
                        column: x => x.InventoryId,
                        principalSchema: "dbo",
                        principalTable: "SeatInventory",
                        principalColumn: "InventoryId",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_Leg_Reservation",
                        column: x => x.ReservationId,
                        principalSchema: "dbo",
                        principalTable: "Reservation",
                        principalColumn: "ReservationId",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "UQ_CabinClass_Code",
                schema: "dbo",
                table: "CabinClass",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_City_Name",
                schema: "dbo",
                table: "City",
                columns: new[] { "CityName", "Region", "Country" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Flight_RouteId",
                schema: "dbo",
                table: "Flight",
                column: "RouteId");

            migrationBuilder.CreateIndex(
                name: "UQ_Flight_Number",
                schema: "dbo",
                table: "Flight",
                column: "FlightNumber",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_FS_FlightDate",
                schema: "dbo",
                table: "FlightSchedule",
                column: "FlightDate");

            migrationBuilder.CreateIndex(
                name: "UQ_FS_FlightDate",
                schema: "dbo",
                table: "FlightSchedule",
                columns: new[] { "FlightId", "FlightDate" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_PassengerType_Code",
                schema: "dbo",
                table: "PassengerType",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_Pay_Reservation",
                schema: "dbo",
                table: "Payment",
                column: "ReservationId");

            migrationBuilder.CreateIndex(
                name: "IX_Res_User",
                schema: "dbo",
                table: "Reservation",
                column: "UserId");

            migrationBuilder.CreateIndex(
                name: "IX_Reservation_PromotionId",
                schema: "dbo",
                table: "Reservation",
                column: "PromotionId");

            migrationBuilder.CreateIndex(
                name: "UQ_Res_Blocking",
                schema: "dbo",
                table: "Reservation",
                column: "BlockingNumber",
                unique: true,
                filter: "[BlockingNumber] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "UQ_Res_Cancellation",
                schema: "dbo",
                table: "Reservation",
                column: "CancellationNumber",
                unique: true,
                filter: "[CancellationNumber] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "UQ_Res_Confirmation",
                schema: "dbo",
                table: "Reservation",
                column: "ConfirmationNumber",
                unique: true,
                filter: "[ConfirmationNumber] IS NOT NULL");

            migrationBuilder.CreateIndex(
                name: "IX_Leg_Inventory",
                schema: "dbo",
                table: "ReservationLeg",
                column: "InventoryId");

            migrationBuilder.CreateIndex(
                name: "UQ_Leg_Order",
                schema: "dbo",
                table: "ReservationLeg",
                columns: new[] { "ReservationId", "Direction", "LegOrder" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_ReservationPassengerType_PassengerTypeId",
                schema: "dbo",
                table: "ReservationPassengerType",
                column: "PassengerTypeId");

            migrationBuilder.CreateIndex(
                name: "IX_Route_DestinationCityId",
                schema: "dbo",
                table: "Route",
                column: "DestinationCityId");

            migrationBuilder.CreateIndex(
                name: "UQ_Route_Pair",
                schema: "dbo",
                table: "Route",
                columns: new[] { "OriginCityId", "DestinationCityId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_SeatInventory_CabinClassId",
                schema: "dbo",
                table: "SeatInventory",
                column: "CabinClassId");

            migrationBuilder.CreateIndex(
                name: "IX_SeatInventory_SmokingOptionId",
                schema: "dbo",
                table: "SeatInventory",
                column: "SmokingOptionId");

            migrationBuilder.CreateIndex(
                name: "UQ_SI_Combo",
                schema: "dbo",
                table: "SeatInventory",
                columns: new[] { "ScheduleId", "CabinClassId", "SmokingOptionId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "UQ_SmokingOption_Code",
                schema: "dbo",
                table: "SmokingOption",
                column: "Code",
                unique: true);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "Administrator",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "AirlinePolicy",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "CancellationPolicy",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Clerk",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Payment",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "PricingRule",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "ReservationLeg",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "ReservationPassengerType",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "SeatInventory",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "PassengerType",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Reservation",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "CabinClass",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "FlightSchedule",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "SmokingOption",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Customer",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Promotion",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Flight",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "UserAccount",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "Route",
                schema: "dbo");

            migrationBuilder.DropTable(
                name: "City",
                schema: "dbo");
        }
    }
}
