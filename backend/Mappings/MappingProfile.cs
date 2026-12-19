// AutoMapper configuration translating EF Core domain entities to API DTOs.
using Ars.Api.DTOs;
using Ars.Api.Models;
using AutoMapper;

namespace Ars.Api.Mappings;

/// <summary>
/// Defines entity-to-DTO projections for reference data, routes, flights, and payments.
/// </summary>
public class MappingProfile : Profile
{
    public MappingProfile()
    {
        CreateMap<City, CityDto>().ReverseMap();
        CreateMap<CabinClass, CabinClassDto>();
        CreateMap<SmokingOption, SmokingOptionDto>();
        CreateMap<PassengerType, PassengerTypeDto>();
        CreateMap<PricingRule, PricingRuleDto>().ReverseMap();
        CreateMap<CancellationPolicy, CancellationPolicyDto>().ReverseMap();
        CreateMap<AirlinePolicy, AirlinePolicyDto>().ReverseMap();
        CreateMap<Promotion, PromotionDto>().ReverseMap();
        CreateMap<Payment, PaymentDto>();
        CreateMap<Models.Route, RouteAdminDto>()
            .ForMember(d => d.OriginCityName, o => o.MapFrom(s => $"{s.OriginCity.CityName} ({s.OriginCity.Region})"))
            .ForMember(d => d.DestinationCityName, o => o.MapFrom(s => $"{s.DestinationCity.CityName} ({s.DestinationCity.Region})"));
        CreateMap<Flight, FlightAdminDto>()
            .ForMember(d => d.OriginCityName, o => o.MapFrom(s => s.Route.OriginCity.CityName))
            .ForMember(d => d.DestinationCityName, o => o.MapFrom(s => s.Route.DestinationCity.CityName))
            .ForMember(d => d.DistanceMiles, o => o.MapFrom(s => s.Route.DistanceMiles));
    }
}
