USE ARS;
GO

DECLARE @StartDate DATE = '2026-11-01';
DECLARE @EndDate   DATE = '2026-12-31';
DECLARE @NowUtc    DATETIME2(0) = SYSUTCDATETIME();

DECLARE @CitySeed TABLE (
    CityName  NVARCHAR(100),
    Region    NVARCHAR(100),
    Country   NVARCHAR(100),
    TimeZone  VARCHAR(50),
    Latitude  DECIMAL(9,6),
    Longitude DECIMAL(9,6)
);
INSERT INTO @CitySeed VALUES
(N'Hanoi',            N'Red River Delta',     N'Vietnam', 'SE Asia Standard Time', 21.028511, 105.804817),
(N'Da Nang',          N'South Central Coast', N'Vietnam', 'SE Asia Standard Time', 16.054407, 108.202164),
(N'Ho Chi Minh City', N'Southeast',           N'Vietnam', 'SE Asia Standard Time', 10.823099, 106.629662);

INSERT INTO dbo.City (CityName, Region, Country, TimeZone, Latitude, Longitude)
SELECT s.CityName, s.Region, s.Country, s.TimeZone, s.Latitude, s.Longitude
FROM @CitySeed s
WHERE NOT EXISTS (
    SELECT 1 FROM dbo.City c
    WHERE c.CityName = s.CityName AND c.Region = s.Region AND c.Country = s.Country
);

DECLARE @HanId INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Hanoi' AND Country = N'Vietnam');
DECLARE @DadId INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Da Nang' AND Country = N'Vietnam');
DECLARE @SgnId INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Ho Chi Minh City' AND Country = N'Vietnam');
DECLARE @SinId INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Singapore');

DECLARE @RouteSeed TABLE (OriginCityId INT, DestinationCityId INT, DistanceMiles DECIMAL(8,2));
INSERT INTO @RouteSeed VALUES
(@HanId, @DadId, 380.00),
(@DadId, @HanId, 380.00),
(@DadId, @SgnId, 375.00),
(@SgnId, @DadId, 375.00),
(@SgnId, @SinId, 680.00),
(@SinId, @SgnId, 680.00);

INSERT INTO dbo.Route (OriginCityId, DestinationCityId, DistanceMiles)
SELECT r.OriginCityId, r.DestinationCityId, r.DistanceMiles
FROM @RouteSeed r
WHERE r.OriginCityId IS NOT NULL AND r.DestinationCityId IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM dbo.Route existing
      WHERE existing.OriginCityId = r.OriginCityId AND existing.DestinationCityId = r.DestinationCityId
  );

DECLARE @FlightSeed TABLE (FlightNumber VARCHAR(10), OriginCityId INT, DestinationCityId INT);
INSERT INTO @FlightSeed VALUES
('JT-801', @HanId, @DadId),
('JT-802', @DadId, @HanId),
('JT-803', @DadId, @SgnId),
('JT-804', @SgnId, @DadId),
('JT-805', @SgnId, @SinId),
('JT-806', @SinId, @SgnId);

INSERT INTO dbo.Flight (RouteId, FlightNumber, IsOperational)
SELECT rt.RouteId, fs.FlightNumber, 1
FROM @FlightSeed fs
INNER JOIN dbo.Route rt ON rt.OriginCityId = fs.OriginCityId AND rt.DestinationCityId = fs.DestinationCityId
WHERE NOT EXISTS (SELECT 1 FROM dbo.Flight f WHERE f.FlightNumber = fs.FlightNumber);

DECLARE @Rotation TABLE (
    FlightNumber    VARCHAR(10),
    DepTimeUtc      TIME(0),
    DurationMinutes INT
);
INSERT INTO @Rotation VALUES
('JT-801', '01:00:00', 80),
('JT-601', '01:30:00', 405),
('JT-803', '03:50:00', 80),
('JT-805', '06:45:00', 125),
('JT-804', '07:30:00', 80),
('JT-203', '10:00:00', 440),
('JT-802', '11:00:00', 80),
('JT-806', '12:30:00', 125),
('JT-101', '13:00:00', 400),
('JT-103', '18:00:00', 460),
('JT-102', '18:30:00', 400),
('JT-501', '23:00:00', 350);

DECLARE @CurDate DATE = @StartDate;
WHILE @CurDate <= @EndDate
BEGIN
    INSERT INTO dbo.FlightSchedule (FlightId, FlightDate, ScheduledDeparture, ScheduledArrival, Status)
    SELECT
        f.FlightId,
        @CurDate,
        DATEADD(SECOND, DATEDIFF(SECOND, '00:00:00', r.DepTimeUtc), CAST(@CurDate AS DATETIME2(0))),
        DATEADD(MINUTE, r.DurationMinutes, DATEADD(SECOND, DATEDIFF(SECOND, '00:00:00', r.DepTimeUtc), CAST(@CurDate AS DATETIME2(0)))),
        CASE
            WHEN DATEADD(MINUTE, r.DurationMinutes, DATEADD(SECOND, DATEDIFF(SECOND, '00:00:00', r.DepTimeUtc), CAST(@CurDate AS DATETIME2(0)))) <= @NowUtc THEN 'Arrived'
            WHEN DATEADD(SECOND, DATEDIFF(SECOND, '00:00:00', r.DepTimeUtc), CAST(@CurDate AS DATETIME2(0))) <= @NowUtc THEN 'Departed'
            ELSE 'Scheduled'
        END
    FROM @Rotation r
    INNER JOIN dbo.Flight f ON f.FlightNumber = r.FlightNumber
    WHERE NOT EXISTS (
        SELECT 1 FROM dbo.FlightSchedule fs
        WHERE fs.FlightId = f.FlightId AND fs.FlightDate = @CurDate
    );

    SET @CurDate = DATEADD(DAY, 1, @CurDate);
END;

INSERT INTO dbo.SeatInventory (ScheduleId, CabinClassId, SmokingOptionId, TotalSeats, AvailableSeats, BaseFare)
SELECT
    fs.ScheduleId,
    c.CabinClassId,
    sm.SmokingOptionId,
    CASE
        WHEN sm.Code = 'NONSMOKING' THEN CASE WHEN c.Code = 'CLUB' THEN 24 WHEN c.Code = 'BUSINESS' THEN 16 ELSE 8 END
        ELSE CASE WHEN c.Code = 'CLUB' THEN 6 ELSE 4 END
    END,
    CASE
        WHEN sm.Code = 'NONSMOKING' THEN CASE WHEN c.Code = 'CLUB' THEN 24 WHEN c.Code = 'BUSINESS' THEN 16 ELSE 8 END
        ELSE CASE WHEN c.Code = 'CLUB' THEN 6 ELSE 4 END
    END,
    ROUND(
        (CASE WHEN ROUND(rt.DistanceMiles * 0.14, 0) < 95 THEN 95 ELSE ROUND(rt.DistanceMiles * 0.14, 0) END)
        * CASE WHEN c.Code = 'FIRST' THEN 2.4 WHEN c.Code = 'BUSINESS' THEN 1.5 ELSE 1.0 END,
        2
    )
FROM dbo.FlightSchedule fs
INNER JOIN dbo.Flight fl ON fl.FlightId = fs.FlightId
INNER JOIN dbo.Route rt ON rt.RouteId = fl.RouteId
CROSS JOIN dbo.CabinClass c
CROSS JOIN dbo.SmokingOption sm
WHERE fs.FlightDate BETWEEN @StartDate AND @EndDate
  AND NOT EXISTS (
      SELECT 1 FROM dbo.SeatInventory si
      WHERE si.ScheduleId = fs.ScheduleId
        AND si.CabinClassId = c.CabinClassId
        AND si.SmokingOptionId = sm.SmokingOptionId
  );

UPDATE dbo.FlightSchedule
SET Status = CASE
    WHEN COALESCE(CurrentArrival, ScheduledArrival) <= @NowUtc THEN 'Arrived'
    ELSE 'Departed'
END
WHERE Status = 'Scheduled'
  AND COALESCE(CurrentDeparture, ScheduledDeparture) <= @NowUtc;
GO
