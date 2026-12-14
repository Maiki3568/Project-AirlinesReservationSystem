IF DB_ID(N'ARS') IS NULL
    CREATE DATABASE ARS;
GO

USE ARS;
GO

DROP TABLE IF EXISTS dbo.Payment;
DROP TABLE IF EXISTS dbo.ReservationLeg;
DROP TABLE IF EXISTS dbo.ReservationPassengerType;
DROP TABLE IF EXISTS dbo.Reservation;
DROP TABLE IF EXISTS dbo.Promotion;
DROP TABLE IF EXISTS dbo.Clerk;
DROP TABLE IF EXISTS dbo.Administrator;
DROP TABLE IF EXISTS dbo.Customer;
DROP TABLE IF EXISTS dbo.UserAccount;
DROP TABLE IF EXISTS dbo.SeatInventory;
DROP TABLE IF EXISTS dbo.SmokingOption;
DROP TABLE IF EXISTS dbo.CabinClass;
DROP TABLE IF EXISTS dbo.FlightSchedule;
DROP TABLE IF EXISTS dbo.Flight;
DROP TABLE IF EXISTS dbo.Route;
DROP TABLE IF EXISTS dbo.City;
DROP TABLE IF EXISTS dbo.PassengerType;
DROP TABLE IF EXISTS dbo.PricingRule;
DROP TABLE IF EXISTS dbo.CancellationPolicy;
DROP TABLE IF EXISTS dbo.AirlinePolicy;
GO

CREATE TABLE dbo.City (
    CityId      INT IDENTITY(1,1) NOT NULL,
    CityName    NVARCHAR(100)  NOT NULL,
    Region      NVARCHAR(100)  NOT NULL,
    Country     NVARCHAR(100)  NOT NULL,
    TimeZone    VARCHAR(50)    NOT NULL,
    Latitude    DECIMAL(9,6)   NOT NULL,
    Longitude   DECIMAL(9,6)   NOT NULL,
    CONSTRAINT PK_City PRIMARY KEY (CityId),
    CONSTRAINT UQ_City_Name UNIQUE (CityName, Region, Country),
    CONSTRAINT CK_City_Lat CHECK (Latitude  BETWEEN -90  AND 90),
    CONSTRAINT CK_City_Lon CHECK (Longitude BETWEEN -180 AND 180)
);
GO

CREATE TABLE dbo.Route (
    RouteId           INT IDENTITY(1,1) NOT NULL,
    OriginCityId      INT           NOT NULL,
    DestinationCityId INT           NOT NULL,
    DistanceMiles     DECIMAL(8,2)  NOT NULL,
    CONSTRAINT PK_Route PRIMARY KEY (RouteId),
    CONSTRAINT FK_Route_Origin FOREIGN KEY (OriginCityId)      REFERENCES dbo.City(CityId),
    CONSTRAINT FK_Route_Dest   FOREIGN KEY (DestinationCityId) REFERENCES dbo.City(CityId),
    CONSTRAINT UQ_Route_Pair   UNIQUE (OriginCityId, DestinationCityId),
    CONSTRAINT CK_Route_Diff   CHECK (OriginCityId <> DestinationCityId),
    CONSTRAINT CK_Route_Dist   CHECK (DistanceMiles > 0)
);
GO

CREATE TABLE dbo.Flight (
    FlightId      INT IDENTITY(1,1) NOT NULL,
    RouteId       INT         NOT NULL,
    FlightNumber  VARCHAR(10) NOT NULL,
    IsOperational BIT         NOT NULL CONSTRAINT DF_Flight_Op DEFAULT (1),
    CONSTRAINT PK_Flight PRIMARY KEY (FlightId),
    CONSTRAINT FK_Flight_Route FOREIGN KEY (RouteId) REFERENCES dbo.Route(RouteId),
    CONSTRAINT UQ_Flight_Number UNIQUE (FlightNumber)
);
GO

CREATE TABLE dbo.FlightSchedule (
    ScheduleId         INT IDENTITY(1,1) NOT NULL,
    FlightId           INT          NOT NULL,
    FlightDate         DATE         NOT NULL,
    ScheduledDeparture DATETIME2(0) NOT NULL,
    ScheduledArrival   DATETIME2(0) NOT NULL,
    CurrentDeparture   DATETIME2(0) NULL,
    CurrentArrival     DATETIME2(0) NULL,
    Status             VARCHAR(15)  NOT NULL CONSTRAINT DF_FS_Status DEFAULT ('Scheduled'),
    CONSTRAINT PK_FlightSchedule PRIMARY KEY (ScheduleId),
    CONSTRAINT FK_FS_Flight FOREIGN KEY (FlightId) REFERENCES dbo.Flight(FlightId),
    CONSTRAINT UQ_FS_FlightDate UNIQUE (FlightId, FlightDate),
    CONSTRAINT CK_FS_Sched CHECK (ScheduledArrival > ScheduledDeparture),
    CONSTRAINT CK_FS_Curr  CHECK (CurrentDeparture IS NULL OR CurrentArrival IS NULL
                                  OR CurrentArrival > CurrentDeparture),
    CONSTRAINT CK_FS_Status CHECK (Status IN ('Scheduled','Delayed','Cancelled','Departed','Arrived'))
);
GO
CREATE INDEX IX_FS_FlightDate ON dbo.FlightSchedule (FlightDate);
GO

CREATE TABLE dbo.CabinClass (
    CabinClassId INT IDENTITY(1,1) NOT NULL,
    Code         VARCHAR(10)   NOT NULL,
    Name         NVARCHAR(50)  NOT NULL,
    CONSTRAINT PK_CabinClass PRIMARY KEY (CabinClassId),
    CONSTRAINT UQ_CabinClass_Code UNIQUE (Code)
);
GO

CREATE TABLE dbo.SmokingOption (
    SmokingOptionId INT IDENTITY(1,1) NOT NULL,
    Code            VARCHAR(10)   NOT NULL,
    Name            NVARCHAR(50)  NOT NULL,
    CONSTRAINT PK_SmokingOption PRIMARY KEY (SmokingOptionId),
    CONSTRAINT UQ_SmokingOption_Code UNIQUE (Code)
);
GO

CREATE TABLE dbo.SeatInventory (
    InventoryId     INT IDENTITY(1,1) NOT NULL,
    ScheduleId      INT           NOT NULL,
    CabinClassId    INT           NOT NULL,
    SmokingOptionId INT           NOT NULL,
    TotalSeats      INT           NOT NULL,
    AvailableSeats  INT           NOT NULL,
    BaseFare        DECIMAL(10,2) NOT NULL,
    RowVersion      ROWVERSION    NOT NULL,
    CONSTRAINT PK_SeatInventory PRIMARY KEY (InventoryId),
    CONSTRAINT FK_SI_Schedule FOREIGN KEY (ScheduleId)      REFERENCES dbo.FlightSchedule(ScheduleId),
    CONSTRAINT FK_SI_Cabin    FOREIGN KEY (CabinClassId)    REFERENCES dbo.CabinClass(CabinClassId),
    CONSTRAINT FK_SI_Smoking  FOREIGN KEY (SmokingOptionId) REFERENCES dbo.SmokingOption(SmokingOptionId),
    CONSTRAINT UQ_SI_Combo    UNIQUE (ScheduleId, CabinClassId, SmokingOptionId),
    CONSTRAINT CK_SI_Total    CHECK (TotalSeats >= 0),
    CONSTRAINT CK_SI_Avail    CHECK (AvailableSeats >= 0 AND AvailableSeats <= TotalSeats),
    CONSTRAINT CK_SI_Fare     CHECK (BaseFare >= 0)
);
GO

CREATE TABLE dbo.PricingRule (
    RuleId          INT IDENTITY(1,1) NOT NULL,
    MinDaysBefore   INT          NOT NULL,
    MaxDaysBefore   INT          NOT NULL,
    PriceMultiplier DECIMAL(5,2) NOT NULL,
    CONSTRAINT PK_PricingRule PRIMARY KEY (RuleId),
    CONSTRAINT CK_PR_Range CHECK (MinDaysBefore >= 0 AND MaxDaysBefore >= MinDaysBefore),
    CONSTRAINT CK_PR_Mult  CHECK (PriceMultiplier > 0)
);
GO

CREATE TABLE dbo.PassengerType (
    PassengerTypeId INT IDENTITY(1,1) NOT NULL,
    Code            VARCHAR(10)   NOT NULL,
    Name            NVARCHAR(50)  NOT NULL,
    FareMultiplier  DECIMAL(5,2)  NOT NULL,
    CONSTRAINT PK_PassengerType PRIMARY KEY (PassengerTypeId),
    CONSTRAINT UQ_PassengerType_Code UNIQUE (Code),
    CONSTRAINT CK_PT_Mult CHECK (FareMultiplier > 0)
);
GO

CREATE TABLE dbo.CancellationPolicy (
    PolicyId      INT IDENTITY(1,1) NOT NULL,
    MinDaysBefore INT           NOT NULL,
    MaxDaysBefore INT           NOT NULL,
    RefundPercent DECIMAL(5,2)  NOT NULL,
    Description   NVARCHAR(200) NULL,
    CONSTRAINT PK_CancellationPolicy PRIMARY KEY (PolicyId),
    CONSTRAINT CK_CP_Range   CHECK (MinDaysBefore >= 0 AND MaxDaysBefore >= MinDaysBefore),
    CONSTRAINT CK_CP_Percent CHECK (RefundPercent BETWEEN 0 AND 100)
);
GO

CREATE TABLE dbo.AirlinePolicy (
    PolicyKey   VARCHAR(50)    NOT NULL,
    PolicyValue NVARCHAR(100)  NOT NULL,
    Description NVARCHAR(200)  NULL,
    CONSTRAINT PK_AirlinePolicy PRIMARY KEY (PolicyKey)
);
GO

CREATE TABLE dbo.Promotion (
    PromotionId     INT IDENTITY(1,1) NOT NULL,
    Description     NVARCHAR(200) NOT NULL,
    DiscountPercent DECIMAL(5,2)  NOT NULL,
    StartDate       DATE          NOT NULL,
    EndDate         DATE          NOT NULL,
    CONSTRAINT PK_Promotion PRIMARY KEY (PromotionId),
    CONSTRAINT CK_Promo_Pct  CHECK (DiscountPercent BETWEEN 0 AND 100),
    CONSTRAINT CK_Promo_Date CHECK (EndDate >= StartDate)
);
GO

CREATE TABLE dbo.UserAccount (
    UserId       VARCHAR(30)   NOT NULL,
    PasswordHash VARCHAR(255)  NOT NULL,
    FirstName    NVARCHAR(50)  NOT NULL,
    LastName     NVARCHAR(50)  NOT NULL,
    Email        NVARCHAR(100) NOT NULL,
    Phone        VARCHAR(20)   NOT NULL,
    CONSTRAINT PK_UserAccount PRIMARY KEY (UserId)
);
GO

CREATE TABLE dbo.Customer (
    UserId              VARCHAR(30)   NOT NULL,
    Address             NVARCHAR(200) NOT NULL,
    Sex                 VARCHAR(10)   NOT NULL,
    Age                 TINYINT       NOT NULL,
    PreferredCardNumber VARCHAR(19)   NOT NULL,
    SkyMiles            INT           NOT NULL CONSTRAINT DF_Customer_Miles DEFAULT (0),
    CONSTRAINT PK_Customer PRIMARY KEY (UserId),
    CONSTRAINT FK_Customer_User FOREIGN KEY (UserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT CK_Customer_Sex   CHECK (Sex IN ('Male','Female','Other')),
    CONSTRAINT CK_Customer_Age   CHECK (Age BETWEEN 1 AND 120),
    CONSTRAINT CK_Customer_Miles CHECK (SkyMiles >= 0)
);
GO

CREATE TABLE dbo.Administrator (
    UserId VARCHAR(30) NOT NULL,
    CONSTRAINT PK_Administrator PRIMARY KEY (UserId),
    CONSTRAINT FK_Admin_User FOREIGN KEY (UserId) REFERENCES dbo.UserAccount(UserId)
);
GO

CREATE TABLE dbo.Clerk (
    UserId VARCHAR(30) NOT NULL,
    CONSTRAINT PK_Clerk PRIMARY KEY (UserId),
    CONSTRAINT FK_Clerk_User FOREIGN KEY (UserId) REFERENCES dbo.UserAccount(UserId)
);
GO

CREATE TABLE dbo.Reservation (
    ReservationId      INT IDENTITY(1,1) NOT NULL,
    UserId             VARCHAR(30)   NOT NULL,
    PromotionId        INT           NULL,
    BlockingNumber     VARCHAR(20)   NULL,
    ConfirmationNumber VARCHAR(20)   NULL,
    CancellationNumber VARCHAR(20)   NULL,
    TicketNumber       VARCHAR(25)   NULL,
    Status             VARCHAR(10)   NOT NULL,
    TripType           VARCHAR(10)   NOT NULL,
    BookingDate        DATETIME2(0)  NOT NULL CONSTRAINT DF_Res_Booking DEFAULT (SYSUTCDATETIME()),
    ConfirmByDate      DATE          NULL,
    HoldExpiresAtUtc   DATETIME2(0)  NULL,
    ReminderSentAt     DATETIME2(0)  NULL,
    TotalAmount        DECIMAL(12,2) NOT NULL,
    RefundAmount       DECIMAL(12,2) NULL,
    ProcessedByUserId  VARCHAR(30)   NULL,
    CONSTRAINT PK_Reservation PRIMARY KEY (ReservationId),
    CONSTRAINT FK_Res_Customer    FOREIGN KEY (UserId)            REFERENCES dbo.Customer(UserId),
    CONSTRAINT FK_Res_Promotion   FOREIGN KEY (PromotionId)       REFERENCES dbo.Promotion(PromotionId),
    CONSTRAINT FK_Res_ProcessedBy FOREIGN KEY (ProcessedByUserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT CK_Res_Status CHECK (Status IN ('Blocked','Confirmed','Cancelled','Expired')),
    CONSTRAINT CK_Res_Trip   CHECK (TripType IN ('OneWay','RoundTrip')),
    CONSTRAINT CK_Res_Block  CHECK (Status <> 'Blocked'   OR BlockingNumber     IS NOT NULL),
    CONSTRAINT CK_Res_Conf   CHECK (Status <> 'Confirmed' OR ConfirmationNumber IS NOT NULL),
    CONSTRAINT CK_Res_Total  CHECK (TotalAmount >= 0),
    CONSTRAINT CK_Res_Refund CHECK (RefundAmount IS NULL OR RefundAmount >= 0)
);
GO
CREATE UNIQUE INDEX UQ_Res_Blocking     ON dbo.Reservation (BlockingNumber)     WHERE BlockingNumber     IS NOT NULL;
CREATE UNIQUE INDEX UQ_Res_Confirmation ON dbo.Reservation (ConfirmationNumber) WHERE ConfirmationNumber IS NOT NULL;
CREATE UNIQUE INDEX UQ_Res_Cancellation ON dbo.Reservation (CancellationNumber) WHERE CancellationNumber IS NOT NULL;
CREATE UNIQUE INDEX UQ_Res_Ticket       ON dbo.Reservation (TicketNumber)       WHERE TicketNumber       IS NOT NULL;
CREATE INDEX IX_Res_User ON dbo.Reservation (UserId);
GO

CREATE TABLE dbo.ReservationPassengerType (
    ReservationId   INT NOT NULL,
    PassengerTypeId INT NOT NULL,
    Quantity        INT NOT NULL,
    CONSTRAINT PK_ResPassengerType PRIMARY KEY (ReservationId, PassengerTypeId),
    CONSTRAINT FK_RPT_Reservation   FOREIGN KEY (ReservationId)   REFERENCES dbo.Reservation(ReservationId),
    CONSTRAINT FK_RPT_PassengerType FOREIGN KEY (PassengerTypeId) REFERENCES dbo.PassengerType(PassengerTypeId),
    CONSTRAINT CK_RPT_Qty CHECK (Quantity > 0)
);
GO

CREATE TABLE dbo.ReservationLeg (
    LegId         INT IDENTITY(1,1) NOT NULL,
    ReservationId INT           NOT NULL,
    InventoryId   INT           NOT NULL,
    LegOrder      TINYINT       NOT NULL,
    Direction     VARCHAR(10)   NOT NULL,
    FareAmount    DECIMAL(12,2) NOT NULL,
    CONSTRAINT PK_ReservationLeg PRIMARY KEY (LegId),
    CONSTRAINT FK_Leg_Reservation FOREIGN KEY (ReservationId) REFERENCES dbo.Reservation(ReservationId),
    CONSTRAINT FK_Leg_Inventory   FOREIGN KEY (InventoryId)   REFERENCES dbo.SeatInventory(InventoryId),
    CONSTRAINT UQ_Leg_Order  UNIQUE (ReservationId, Direction, LegOrder),
    CONSTRAINT CK_Leg_Dir    CHECK (Direction IN ('Onward','Return')),
    CONSTRAINT CK_Leg_Order  CHECK (LegOrder >= 1),
    CONSTRAINT CK_Leg_Fare   CHECK (FareAmount >= 0)
);
GO
CREATE INDEX IX_Leg_Inventory ON dbo.ReservationLeg (InventoryId);
GO

CREATE TABLE dbo.Payment (
    PaymentId            INT IDENTITY(1,1) NOT NULL,
    ReservationId        INT           NOT NULL,
    PaymentType          VARCHAR(10)   NOT NULL,
    Status               VARCHAR(20)   NOT NULL CONSTRAINT DF_Pay_Status DEFAULT ('Succeeded'),
    Amount               DECIMAL(12,2) NOT NULL,
    CardLast4            CHAR(4)       NOT NULL,
    CardBrand            VARCHAR(20)   NULL,
    CardExpiry           VARCHAR(7)    NULL,
    IdempotencyKey       VARCHAR(64)   NULL,
    GatewayTransactionId VARCHAR(64)   NULL,
    FailureReason        NVARCHAR(255) NULL,
    ParentPaymentId      INT           NULL,
    ProcessedByUserId    VARCHAR(30)   NULL,
    PaymentDate          DATETIME2(0)  NOT NULL CONSTRAINT DF_Pay_Date DEFAULT (SYSUTCDATETIME()),
    CONSTRAINT PK_Payment PRIMARY KEY (PaymentId),
    CONSTRAINT FK_Pay_Reservation FOREIGN KEY (ReservationId)     REFERENCES dbo.Reservation(ReservationId),
    CONSTRAINT FK_Pay_Parent      FOREIGN KEY (ParentPaymentId)   REFERENCES dbo.Payment(PaymentId),
    CONSTRAINT FK_Pay_ProcessedBy FOREIGN KEY (ProcessedByUserId) REFERENCES dbo.UserAccount(UserId),
    CONSTRAINT CK_Pay_Type   CHECK (PaymentType IN ('Charge','Refund')),
    CONSTRAINT CK_Pay_Status CHECK (Status IN ('Pending','Succeeded','Failed','Refunded','PartiallyRefunded')),
    CONSTRAINT CK_Pay_Amount CHECK (Amount > 0)
);
GO
CREATE INDEX IX_Pay_Reservation ON dbo.Payment (ReservationId);
CREATE UNIQUE INDEX UQ_Pay_Idempotency ON dbo.Payment (IdempotencyKey) WHERE IdempotencyKey IS NOT NULL;
GO
