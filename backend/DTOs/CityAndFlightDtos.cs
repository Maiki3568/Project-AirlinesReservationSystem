using System.ComponentModel.DataAnnotations;

namespace Ars.Api.DTOs;

public class CityDto
{
    public int CityId { get; set; }
    public string CityName { get; set; } = string.Empty;
    public string Region { get; set; } = string.Empty;
    public string Country { get; set; } = string.Empty;
    public string TimeZone { get; set; } = string.Empty;
    public decimal Latitude { get; set; }
    public decimal Longitude { get; set; }
}

public class NearestCitySuggestionDto
{
    public CityDto City { get; set; } = null!;
    public double DistanceMiles { get; set; }
    public double DistanceKm { get; set; }
}

public class CityResolutionResultDto
{
    public string Query { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public CityDto? MatchedCity { get; set; }
    public List<CityDto> AmbiguousCandidates { get; set; } = new();
    public List<NearestCitySuggestionDto> NearestCities { get; set; } = new();
    public bool KnownCoordinates { get; set; }
}

public class PassengerCountDto
{
    public int PassengerTypeId { get; set; }
    public int Quantity { get; set; }
}

public class FlightSearchRequestDto
{
    [Required]
    public int OriginCityId { get; set; }

    [Required]
    public int DestinationCityId { get; set; }

    [Required]
    public int CabinClassId { get; set; }

    [Required]
    public int SmokingOptionId { get; set; }

    [Required]
    public string TripType { get; set; } = "OneWay";

    [Required]
    public DateOnly DepartureDate { get; set; }

    public DateOnly? DepartureDateEnd { get; set; }
    public DateOnly? ReturnDate { get; set; }
    public DateOnly? ReturnDateEnd { get; set; }

    [Required]
    public List<PassengerCountDto> Passengers { get; set; } = new();
}

public class FlightLegOptionDto
{
    public int InventoryId { get; set; }
    public int ScheduleId { get; set; }
    public string FlightNumber { get; set; } = string.Empty;
    public DateOnly FlightDate { get; set; }
    public string OriginCityName { get; set; } = string.Empty;
    public string OriginRegion { get; set; } = string.Empty;
    public string OriginTimeZone { get; set; } = string.Empty;
    public string DestinationCityName { get; set; } = string.Empty;
    public string DestinationRegion { get; set; } = string.Empty;
    public string DestinationTimeZone { get; set; } = string.Empty;
    public DateTime ScheduledDepartureUtc { get; set; }
    public DateTime ScheduledArrivalUtc { get; set; }
    public DateTime OriginLocalDeparture { get; set; }
    public DateTime DestinationLocalArrival { get; set; }
    public DateTime? CurrentDepartureUtc { get; set; }
    public DateTime? CurrentArrivalUtc { get; set; }
    public DateTime? OriginLocalCurrentDeparture { get; set; }
    public DateTime? DestinationLocalCurrentArrival { get; set; }
    public bool HasLastMinuteChange { get; set; }
    public int DurationMinutes { get; set; }
    public decimal DistanceMiles { get; set; }
    public string Status { get; set; } = string.Empty;
    public string CabinClassCode { get; set; } = string.Empty;
    public string CabinClassName { get; set; } = string.Empty;
    public string SmokingOptionCode { get; set; } = string.Empty;
    public string SmokingOptionName { get; set; } = string.Empty;
    public int AvailableSeats { get; set; }
    public decimal BaseFare { get; set; }
    public decimal ComputedFare { get; set; }
}

public class ItineraryOptionDto
{
    public string ItineraryKey { get; set; } = string.Empty;
    public bool IsTransfer { get; set; }
    public List<string> StopoverCities { get; set; } = new();
    public int TotalDurationMinutes { get; set; }
    public decimal TotalDistanceMiles { get; set; }
    public int MinAvailableSeats { get; set; }
    public decimal TotalFare { get; set; }
    public bool CanBlock { get; set; }
    public DateOnly? ConfirmByDate { get; set; }
    public List<FlightLegOptionDto> Legs { get; set; } = new();
}

public class FlightSearchResponseDto
{
    public bool HasDirectOnward { get; set; }
    public bool HasDirectReturn { get; set; }
    public int BlockCutoffDays { get; set; }
    public int MaxAdvanceBookingDays { get; set; }
    public List<ItineraryOptionDto> OnwardOptions { get; set; } = new();
    public List<ItineraryOptionDto> ReturnOptions { get; set; } = new();
    public List<CancellationPolicyDto> CancellationPolicies { get; set; } = new();
    public List<PromotionDto> ActivePromotions { get; set; } = new();
}

public class FlightQuoteRequestDto
{
    [Required]
    public List<int> OnwardInventoryIds { get; set; } = new();
    public List<int> ReturnInventoryIds { get; set; } = new();
    [Required]
    public List<PassengerCountDto> Passengers { get; set; } = new();
    public int? PromotionId { get; set; }
}

public class FlightQuoteResponseDto
{
    public decimal Subtotal { get; set; }
    public decimal DiscountPercent { get; set; }
    public decimal DiscountAmount { get; set; }
    public decimal TaxRatePercent { get; set; }
    public decimal TaxAmount { get; set; }
    public decimal TotalAmount { get; set; }
    public int TotalPassengers { get; set; }
    public int EstimatedSkyMiles { get; set; }
    public bool CanBlock { get; set; }
    public DateOnly? ConfirmByDate { get; set; }
    public string? BlockRestrictionReason { get; set; }
    public List<CancellationPolicyDto> CancellationPolicies { get; set; } = new();
}

public class FlightLookupDto
{
    public int ScheduleId { get; set; }
    public string FlightNumber { get; set; } = string.Empty;
    public bool IsOperational { get; set; }
    public DateOnly FlightDate { get; set; }
    public string OriginCity { get; set; } = string.Empty;
    public string DestinationCity { get; set; } = string.Empty;
    public string OriginTimeZone { get; set; } = string.Empty;
    public string DestinationTimeZone { get; set; } = string.Empty;
    public decimal DistanceMiles { get; set; }
    public DateTime ScheduledDepartureUtc { get; set; }
    public DateTime ScheduledArrivalUtc { get; set; }
    public DateTime OriginLocalDeparture { get; set; }
    public DateTime DestinationLocalArrival { get; set; }
    public DateTime? CurrentDepartureUtc { get; set; }
    public DateTime? CurrentArrivalUtc { get; set; }
    public DateTime? OriginLocalCurrentDeparture { get; set; }
    public DateTime? DestinationLocalCurrentArrival { get; set; }
    public bool HasLastMinuteChange { get; set; }
    public int DurationMinutes { get; set; }
    public string Status { get; set; } = string.Empty;
    public List<SeatTierDto> SeatTiers { get; set; } = new();
}

public class SeatTierDto
{
    public int InventoryId { get; set; }
    public int CabinClassId { get; set; }
    public string CabinClassCode { get; set; } = string.Empty;
    public string CabinClassName { get; set; } = string.Empty;
    public int SmokingOptionId { get; set; }
    public string SmokingOptionCode { get; set; } = string.Empty;
    public string SmokingOptionName { get; set; } = string.Empty;
    public int TotalSeats { get; set; }
    public int AvailableSeats { get; set; }
    public decimal BaseFare { get; set; }
}
