using Ars.Api.DTOs;

namespace Ars.Api.Services.Interfaces;

public interface IAuthService
{
    Task<AuthResponseDto> RegisterAsync(RegisterRequestDto dto);
    Task<AuthResponseDto> LoginAsync(LoginRequestDto dto);
    Task<UserInfoDto> GetCurrentUserAsync(string userId);
}

public interface IProfileService
{
    Task<CustomerProfileDto> GetProfileAsync(string userId);
    Task<CustomerProfileDto> UpdateProfileAsync(string userId, UpdateProfileDto dto);
}

public interface ICityResolutionService
{
    Task<List<CityDto>> GetAllCitiesAsync();
    Task<CityResolutionResultDto> ResolveCityAsync(string query);
}

public interface IPricingService
{
    Task<decimal> CalculateLegFareAsync(int inventoryId, List<PassengerCountDto> passengers);
    Task<FlightQuoteResponseDto> CalculateQuoteAsync(FlightQuoteRequestDto dto);
}

public interface IRouteSearchService
{
    Task<(List<ItineraryOptionDto> Options, bool HasDirect)> FindItinerariesAsync(
        int originCityId,
        int destinationCityId,
        int cabinClassId,
        int smokingOptionId,
        DateOnly startDate,
        DateOnly endDate,
        List<PassengerCountDto> passengers);
}

public interface IFlightService
{
    Task<FlightSearchResponseDto> SearchAvailabilityAsync(FlightSearchRequestDto dto);
    Task<FlightLookupDto> LookupFlightAsync(string flightNumber, DateOnly flightDate);
    Task<FlightLookupDto> GetScheduleDetailAsync(int scheduleId);
    Task<ReferenceDataDto> GetReferenceDataAsync();
    Task<List<PromotionDto>> GetActivePromotionsAsync();
}

public interface IReservationService
{
    Task<ReservationDetailDto> BlockReservationAsync(string userId, CreateReservationRequestDto dto, string? processedByUserId = null);
    Task<ReservationDetailDto> BuyReservationAsync(string userId, CreateReservationRequestDto dto, string? processedByUserId = null);
    Task<ReservationDetailDto> PayReservationAsync(string userId, PayReservationRequestDto dto, bool isStaff = false, string? processedByUserId = null);
    Task<ReservationDetailDto> ConfirmBlockedReservationAsync(string userId, ConfirmReservationRequestDto dto, bool isStaff = false, string? processedByUserId = null);
    Task<ReservationDetailDto> RescheduleReservationAsync(string userId, RescheduleReservationRequestDto dto, bool isStaff = false, string? processedByUserId = null);
    Task<CancelPreviewDto> GetCancelPreviewAsync(string userId, string code, bool isStaff = false);
    Task<ReservationDetailDto> CancelReservationAsync(string userId, CancelReservationRequestDto dto, bool isStaff = false, string? processedByUserId = null);
    Task<ReservationDetailDto> GetReservationStatusAsync(string userId, string code, bool isStaff = false);
    Task<List<ReservationDetailDto>> GetMyReservationsAsync(string userId, string? status = null);
}

public interface IAdminService
{
    Task<AdminDashboardDto> GetDashboardAsync();
    Task<List<CityDto>> GetCitiesAsync();
    Task<CityDto> CreateCityAsync(CityDto dto);
    Task<CityDto> UpdateCityAsync(int id, CityDto dto);
    Task DeleteCityAsync(int id);
    Task<List<RouteAdminDto>> GetRoutesAsync();
    Task<RouteAdminDto> CreateRouteAsync(CreateUpdateRouteDto dto);
    Task<RouteAdminDto> UpdateRouteAsync(int id, CreateUpdateRouteDto dto);
    Task DeleteRouteAsync(int id);
    Task<List<FlightAdminDto>> GetFlightsAsync();
    Task<FlightAdminDto> CreateFlightAsync(CreateUpdateFlightDto dto);
    Task<FlightAdminDto> UpdateFlightAsync(int id, CreateUpdateFlightDto dto);
    Task DeleteFlightAsync(int id);
    Task<List<ScheduleAdminDto>> GetSchedulesAsync(string? flightNumber = null, string? status = null, DateOnly? fromDate = null, DateOnly? toDate = null);
    Task<ScheduleAdminDto> CreateScheduleAsync(CreateScheduleDto dto);
    Task<ScheduleAdminDto> UpdateScheduleAsync(int id, UpdateScheduleDto dto);
    Task DeleteScheduleAsync(int id);
    Task<List<SeatTierDto>> GetScheduleInventoriesAsync(int scheduleId);
    Task<SeatTierDto> UpsertScheduleInventoryAsync(int scheduleId, UpsertSeatInventoryDto dto);
    Task<SchedulePassengersResponseDto> GetSchedulePassengersAsync(int scheduleId);
    Task<List<ReservationDetailDto>> GetAllReservationsAsync(string? search = null, string? status = null);
    Task<ReservationDetailDto> BookForCustomerAsync(AdminBookForUserDto dto, string? processedByUserId = null);
    Task<List<AdminUserDto>> GetUsersAsync();
    Task<AdminUserDto> CreateStaffUserAsync(CreateStaffUserDto dto);
    Task<AdminUserDto> UpdateUserRolesAsync(string userId, UpdateUserRolesDto dto);
    Task<List<PricingRuleDto>> GetPricingRulesAsync();
    Task<PricingRuleDto> UpsertPricingRuleAsync(int? id, PricingRuleDto dto);
    Task DeletePricingRuleAsync(int id);
    Task<List<CancellationPolicyDto>> GetCancellationPoliciesAsync();
    Task<CancellationPolicyDto> UpsertCancellationPolicyAsync(int? id, CancellationPolicyDto dto);
    Task DeleteCancellationPolicyAsync(int id);
    Task<List<AirlinePolicyDto>> GetAirlinePoliciesAsync();
    Task<AirlinePolicyDto> UpsertAirlinePolicyAsync(AirlinePolicyDto dto);
    Task<List<PromotionDto>> GetPromotionsAsync();
    Task<PromotionDto> UpsertPromotionAsync(int? id, PromotionDto dto);
    Task DeletePromotionAsync(int id);
}
