USE ARS;
GO

DECLARE @StartDate DATE = '2026-12-17';
DECLARE @EndDate   DATE = '2027-02-28';
DECLARE @NowUtc    DATETIME2(0) = SYSUTCDATETIME();

DECLARE @Rotation TABLE (
    FlightNumber    VARCHAR(10),
    DepTimeUtc      TIME(0),
    DurationMinutes INT,
    FromDate        DATE,
    ToDate          DATE
);
INSERT INTO @Rotation VALUES
('JT-301', '09:30:00', 780, '2026-12-17', '2026-12-31'),
('JT-315', '15:00:00', 390, '2026-12-17', '2026-12-31'),
('JT-801', '01:00:00', 80,  '2027-01-01', '2027-02-28'),
('JT-803', '03:50:00', 80,  '2027-01-01', '2027-02-28'),
('JT-101', '13:00:00', 400, '2027-01-01', '2027-02-28'),
('JT-103', '18:00:00', 460, '2027-01-01', '2027-02-28');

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
    WHERE @CurDate BETWEEN r.FromDate AND r.ToDate
      AND NOT EXISTS (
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
GO
