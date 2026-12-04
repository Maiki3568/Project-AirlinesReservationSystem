USE ARS;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.CabinClass WHERE Code = 'FIRST')
    INSERT INTO dbo.CabinClass (Code, Name) VALUES ('FIRST', 'First Class');
IF NOT EXISTS (SELECT 1 FROM dbo.CabinClass WHERE Code = 'BUSINESS')
    INSERT INTO dbo.CabinClass (Code, Name) VALUES ('BUSINESS', 'Business Class');
IF NOT EXISTS (SELECT 1 FROM dbo.CabinClass WHERE Code = 'CLUB')
    INSERT INTO dbo.CabinClass (Code, Name) VALUES ('CLUB', 'Club Class');

IF NOT EXISTS (SELECT 1 FROM dbo.SmokingOption WHERE Code = 'SMOKING')
    INSERT INTO dbo.SmokingOption (Code, Name) VALUES ('SMOKING', 'Smoking');
IF NOT EXISTS (SELECT 1 FROM dbo.SmokingOption WHERE Code = 'NONSMOKING')
    INSERT INTO dbo.SmokingOption (Code, Name) VALUES ('NONSMOKING', 'Non-smoking');

IF NOT EXISTS (SELECT 1 FROM dbo.PassengerType WHERE Code = 'ADULT')
    INSERT INTO dbo.PassengerType (Code, Name, FareMultiplier) VALUES ('ADULT', 'Adult', 1.00);
IF NOT EXISTS (SELECT 1 FROM dbo.PassengerType WHERE Code = 'CHILD')
    INSERT INTO dbo.PassengerType (Code, Name, FareMultiplier) VALUES ('CHILD', 'Child', 0.75);
IF NOT EXISTS (SELECT 1 FROM dbo.PassengerType WHERE Code = 'SENIOR')
    INSERT INTO dbo.PassengerType (Code, Name, FareMultiplier) VALUES ('SENIOR', 'Senior citizen', 0.90);

IF NOT EXISTS (SELECT 1 FROM dbo.PricingRule)
BEGIN
    INSERT INTO dbo.PricingRule (MinDaysBefore, MaxDaysBefore, PriceMultiplier) VALUES
        (0, 6, 1.50),
        (7, 13, 1.20),
        (14, 29, 1.00),
        (30, 59, 0.90),
        (60, 365, 0.80);
END

IF NOT EXISTS (SELECT 1 FROM dbo.CancellationPolicy)
BEGIN
    INSERT INTO dbo.CancellationPolicy (MinDaysBefore, MaxDaysBefore, RefundPercent, Description) VALUES
        (30, 365, 100, N'30+ days before departure: full refund'),
        (14, 29, 75, N'14-29 days before departure: 75% refund'),
        (7, 13, 50, N'7-13 days before departure: 50% refund'),
        (0, 6, 0, N'Less than 7 days before departure: no refund');
END

IF NOT EXISTS (SELECT 1 FROM dbo.AirlinePolicy WHERE PolicyKey = 'BlockCutoffDays')
    INSERT INTO dbo.AirlinePolicy (PolicyKey, PolicyValue, Description) VALUES
        ('BlockCutoffDays', '14', N'Blocking not allowed within 2 weeks of departure; final decision due 2 weeks before');
IF NOT EXISTS (SELECT 1 FROM dbo.AirlinePolicy WHERE PolicyKey = 'ReminderDaysBefore')
    INSERT INTO dbo.AirlinePolicy (PolicyKey, PolicyValue, Description) VALUES
        ('ReminderDaysBefore', '21', N'Reminder email 3 weeks before departure');
IF NOT EXISTS (SELECT 1 FROM dbo.AirlinePolicy WHERE PolicyKey = 'MaxAdvanceBookingDays')
    INSERT INTO dbo.AirlinePolicy (PolicyKey, PolicyValue, Description) VALUES
        ('MaxAdvanceBookingDays', '365', N'Calendar hides dates further ahead than this');

IF NOT EXISTS (SELECT 1 FROM dbo.City)
BEGIN
    INSERT INTO dbo.City (CityName, Region, Country, TimeZone, Latitude, Longitude) VALUES
        (N'New York', N'New York', N'United States', 'Eastern Standard Time', 40.712776, -74.005974),
        (N'London', N'Greater London', N'United Kingdom', 'GMT Standard Time', 51.507351, -0.127758),
        (N'Sydney', N'New South Wales', N'Australia', 'AUS Eastern Standard Time', -33.868820, 151.209290),
        (N'Dubai', N'Dubai', N'United Arab Emirates', 'Arabian Standard Time', 25.204849, 55.270782),
        (N'Tokyo', N'Kanto', N'Japan', 'Tokyo Standard Time', 35.676192, 139.650311),
        (N'Paris', N'Ile-de-France', N'France', 'Romance Standard Time', 48.856613, 2.352222),
        (N'Los Angeles', N'California', N'United States', 'Pacific Standard Time', 34.052235, -118.243683),
        (N'Singapore', N'Central Singapore', N'Singapore', 'Singapore Standard Time', 1.352083, 103.819839),
        (N'Springfield', N'Illinois', N'United States', 'Central Standard Time', 39.781721, -89.650148),
        (N'Springfield', N'Missouri', N'United States', 'Central Standard Time', 37.208957, -93.292299);
END

DECLARE @NYC INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'New York');
DECLARE @LHR INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'London');
DECLARE @SYD INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Sydney');
DECLARE @DXB INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Dubai');
DECLARE @TYO INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Tokyo');
DECLARE @PAR INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Paris');
DECLARE @LAX INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Los Angeles');
DECLARE @SIN INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Singapore');
DECLARE @SPI INT = (SELECT TOP 1 CityId FROM dbo.City WHERE CityName = N'Springfield' AND Region = N'Illinois');

IF NOT EXISTS (SELECT 1 FROM dbo.Route)
BEGIN
    INSERT INTO dbo.Route (OriginCityId, DestinationCityId, DistanceMiles) VALUES
        (@NYC, @LHR, 3459.00),
        (@LHR, @NYC, 3459.00),
        (@SYD, @DXB, 7481.00),
        (@DXB, @SYD, 7481.00),
        (@DXB, @LHR, 3414.00),
        (@LHR, @DXB, 3414.00),
        (@NYC, @TYO, 6740.00),
        (@TYO, @NYC, 6740.00),
        (@DXB, @PAR, 3260.00),
        (@PAR, @DXB, 3260.00),
        (@LAX, @SYD, 7488.00),
        (@SYD, @LAX, 7488.00),
        (@NYC, @LAX, 2451.00),
        (@LAX, @NYC, 2451.00),
        (@SIN, @TYO, 3304.00),
        (@TYO, @SIN, 3304.00),
        (@SPI, @NYC, 770.00),
        (@NYC, @SPI, 770.00);
END

IF NOT EXISTS (SELECT 1 FROM dbo.Promotion)
BEGIN
    INSERT INTO dbo.Promotion (Description, DiscountPercent, StartDate, EndDate) VALUES
        (N'Early Bird Luxury Charter Discount', 10.00, DATEADD(DAY, -30, CAST(SYSUTCDATETIME() AS DATE)), DATEADD(DAY, 180, CAST(SYSUTCDATETIME() AS DATE))),
        (N'Jetly SkyMiles Preferred Offer', 15.00, DATEADD(DAY, -15, CAST(SYSUTCDATETIME() AS DATE)), DATEADD(DAY, 120, CAST(SYSUTCDATETIME() AS DATE)));
END
GO
