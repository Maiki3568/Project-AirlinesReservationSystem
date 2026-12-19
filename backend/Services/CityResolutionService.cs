// City disambiguation and nearest-served-hub lookup using reference coordinates and Haversine distance.
using Ars.Api.Data;
using Ars.Api.DTOs;
using Ars.Api.Services.Interfaces;
using AutoMapper;
using Microsoft.EntityFrameworkCore;

namespace Ars.Api.Services;

/// <summary>
/// Resolves ambiguous city names by region/country and suggests closest served airports for unserved cities.
/// </summary>
public class CityResolutionService : ICityResolutionService
{
    private readonly ArsDbContext _db;
    private readonly IMapper _mapper;

    private static readonly Dictionary<string, (double Lat, double Lon)> ReferenceCityCoordinates =
        new(StringComparer.OrdinalIgnoreCase)
        {
            ["Boston"] = (42.360082, -71.058880),
            ["San Jose"] = (37.338208, -121.886329),
            ["San Francisco"] = (37.774929, -122.419418),
            ["Oakland"] = (37.804363, -122.271111),
            ["Miami"] = (25.761681, -80.191788),
            ["Chicago"] = (41.878113, -87.629799),
            ["Seattle"] = (47.606209, -122.332069),
            ["Washington"] = (38.907192, -77.036873),
            ["Dallas"] = (32.776665, -96.796989),
            ["Atlanta"] = (33.748997, -84.387985),
            ["Houston"] = (29.760427, -95.369804),
            ["Toronto"] = (43.653225, -79.383186),
            ["Manchester"] = (53.480759, -2.242631),
            ["Birmingham"] = (52.486244, -1.890401),
            ["Melbourne"] = (-37.813629, 144.963058),
            ["Brisbane"] = (-27.469770, 153.025131),
            ["Osaka"] = (34.693738, 135.502165),
            ["Seoul"] = (37.566536, 126.977966),
            ["Bangkok"] = (13.756331, 100.501762),
            ["Ho Chi Minh"] = (10.823099, 106.629662),
            ["Hanoi"] = (21.027763, 105.834160),
            ["Da Nang"] = (16.054407, 108.202164),
            ["Frankfurt"] = (50.110924, 8.682127),
            ["Rome"] = (41.902782, 12.496366),
            ["Madrid"] = (40.416775, -3.703790),
            ["Abu Dhabi"] = (24.453884, 54.377342),
            ["Doha"] = (25.285447, 51.531040)
        };

    public CityResolutionService(ArsDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<List<CityDto>> GetAllCitiesAsync()
    {
        var cities = await _db.Cities.OrderBy(c => c.CityName).ThenBy(c => c.Region).ToListAsync();
        return _mapper.Map<List<CityDto>>(cities);
    }

    public async Task<CityResolutionResultDto> ResolveCityAsync(string query)
    {
        var trimmed = (query ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(trimmed))
        {
            throw new ArgumentException("City search text is required.");
        }

        var allCities = await _db.Cities
            .Include(c => c.OriginRoutes)
            .Include(c => c.DestinationRoutes)
            .OrderBy(c => c.CityName)
            .ToListAsync();

        var servedCities = allCities
            .Where(c => c.OriginRoutes.Any() || c.DestinationRoutes.Any())
            .ToList();

        var exactMatches = allCities
            .Where(c => c.CityName.Equals(trimmed, StringComparison.OrdinalIgnoreCase) ||
                        $"{c.CityName}, {c.Region}".Equals(trimmed, StringComparison.OrdinalIgnoreCase))
            .ToList();

        if (exactMatches.Count == 0)
        {
            exactMatches = allCities
                .Where(c => c.CityName.Contains(trimmed, StringComparison.OrdinalIgnoreCase))
                .ToList();
        }

        if (exactMatches.Count == 1)
        {
            var matched = exactMatches[0];
            var isServed = matched.OriginRoutes.Any() || matched.DestinationRoutes.Any();
            if (isServed)
            {
                return new CityResolutionResultDto
                {
                    Query = trimmed,
                    Status = "Resolved",
                    MatchedCity = _mapper.Map<CityDto>(matched),
                    KnownCoordinates = true
                };
            }

            var nearestFromMatched = ComputeNearestCities((double)matched.Latitude, (double)matched.Longitude, servedCities);
            return new CityResolutionResultDto
            {
                Query = trimmed,
                Status = "NotServed",
                MatchedCity = _mapper.Map<CityDto>(matched),
                NearestCities = nearestFromMatched,
                KnownCoordinates = true
            };
        }

        if (exactMatches.Count > 1)
        {
            return new CityResolutionResultDto
            {
                Query = trimmed,
                Status = "Ambiguous",
                AmbiguousCandidates = _mapper.Map<List<CityDto>>(exactMatches),
                KnownCoordinates = true
            };
        }

        if (TryFindReferenceCoordinates(trimmed, out var coords))
        {
            var nearest = ComputeNearestCities(coords.Lat, coords.Lon, servedCities);
            return new CityResolutionResultDto
            {
                Query = trimmed,
                Status = "NotServed",
                NearestCities = nearest,
                KnownCoordinates = true
            };
        }

        return new CityResolutionResultDto
        {
            Query = trimmed,
            Status = "NotServed",
            NearestCities = servedCities
                .Select(c => new NearestCitySuggestionDto
                {
                    City = _mapper.Map<CityDto>(c),
                    DistanceMiles = 0,
                    DistanceKm = 0
                })
                .Take(5)
                .ToList(),
            KnownCoordinates = false
        };
    }

    private static bool TryFindReferenceCoordinates(string query, out (double Lat, double Lon) coords)
    {
        if (ReferenceCityCoordinates.TryGetValue(query, out coords))
        {
            return true;
        }

        foreach (var kv in ReferenceCityCoordinates)
        {
            if (kv.Key.Contains(query, StringComparison.OrdinalIgnoreCase) ||
                query.Contains(kv.Key, StringComparison.OrdinalIgnoreCase))
            {
                coords = kv.Value;
                return true;
            }
        }

        coords = default;
        return false;
    }

    private List<NearestCitySuggestionDto> ComputeNearestCities(double lat, double lon, List<Models.City> servedCities)
    {
        return servedCities
            .Select(c =>
            {
                var miles = HaversineMiles(lat, lon, (double)c.Latitude, (double)c.Longitude);
                return new NearestCitySuggestionDto
                {
                    City = _mapper.Map<CityDto>(c),
                    DistanceMiles = Math.Round(miles, 1),
                    DistanceKm = Math.Round(miles * 1.60934, 1)
                };
            })
            .OrderBy(x => x.DistanceMiles)
            .Take(3)
            .ToList();
    }

    private static double HaversineMiles(double lat1, double lon1, double lat2, double lon2)
    {
        const double EarthRadiusMiles = 3958.8;
        var dLat = DegreesToRadians(lat2 - lat1);
        var dLon = DegreesToRadians(lon2 - lon1);
        var a = Math.Sin(dLat / 2) * Math.Sin(dLat / 2) +
                Math.Cos(DegreesToRadians(lat1)) * Math.Cos(DegreesToRadians(lat2)) *
                Math.Sin(dLon / 2) * Math.Sin(dLon / 2);
        var c = 2 * Math.Atan2(Math.Sqrt(a), Math.Sqrt(1 - a));
        return EarthRadiusMiles * c;
    }

    private static double DegreesToRadians(double deg) => deg * (Math.PI / 180.0);
}
