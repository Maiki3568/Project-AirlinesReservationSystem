import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRightLeft, CheckCircle2, Clock, Compass, CreditCard, MapPin, Plane, Search, Sparkles, Tag } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { flightApi } from '../services/flightApi';
import { reservationApi } from '../services/reservationApi';
import { CancellationPolicyTable } from '../components/CancellationPolicyTable';
import { StatusBadge } from '../components/StatusBadge';
import {
  City,
  CityResolutionResult,
  FlightQuoteResponse,
  FlightSearchResponse,
  ItineraryOption,
  PassengerCount,
  ReferenceData,
  ReservationDetail,
} from '../types';
import { formatCurrency, formatDateOnly, formatDuration, formatTimeOnly } from '../utils/formatters';

export const BookingSearchPage: React.FC = () => {
  const { isAuthenticated, isCustomer } = useAuth();
  const navigate = useNavigate();

  const [refData, setRefData] = useState<ReferenceData | null>(null);
  const [cities, setCities] = useState<City[]>([]);

  const [originQuery, setOriginQuery] = useState('New York');
  const [destQuery, setDestQuery] = useState('London');
  const [originCity, setOriginCity] = useState<City | null>(null);
  const [destCity, setDestCity] = useState<City | null>(null);
  const [originResolution, setOriginResolution] = useState<CityResolutionResult | null>(null);
  const [destResolution, setDestResolution] = useState<CityResolutionResult | null>(null);

  const [tripType, setTripType] = useState<'OneWay' | 'RoundTrip'>('OneWay');
  const [useDateRange, setUseDateRange] = useState(false);
  const todayStr = new Date().toISOString().split('T')[0];

  const [departureDate, setDepartureDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 25);
    return d.toISOString().split('T')[0];
  });
  const [departureDateEnd, setDepartureDateEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 36);
    return d.toISOString().split('T')[0];
  });
  const [returnDate, setReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 35);
    return d.toISOString().split('T')[0];
  });
  const [returnDateEnd, setReturnDateEnd] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 45);
    return d.toISOString().split('T')[0];
  });

  const [cabinClassId, setCabinClassId] = useState<number>(0);
  const [smokingOptionId, setSmokingOptionId] = useState<number>(0);
  const [paxCounts, setPaxCounts] = useState<Record<number, number>>({});

  const [searchResult, setSearchResult] = useState<FlightSearchResponse | null>(null);
  const [selectedOnward, setSelectedOnward] = useState<ItineraryOption | null>(null);
  const [selectedReturn, setSelectedReturn] = useState<ItineraryOption | null>(null);
  const [selectedPromotionId, setSelectedPromotionId] = useState<number | null>(null);
  const [quote, setQuote] = useState<FlightQuoteResponse | null>(null);
  const [cardNumber, setCardNumber] = useState('');

  const [searching, setSearching] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdReservation, setCreatedReservation] = useState<ReservationDetail | null>(null);

  useEffect(() => {
    Promise.all([flightApi.getReferenceData(), flightApi.getCities()])
      .then(([rd, cityList]) => {
        setRefData(rd);
        setCities(cityList);
        const firstCabin = rd.cabinClasses[0]?.cabinClassId || 1;
        const nonSmoking =
          rd.smokingOptions.find((s) => s.code === 'NONSMOKING')?.smokingOptionId ||
          rd.smokingOptions[0]?.smokingOptionId ||
          1;
        setCabinClassId(firstCabin);
        setSmokingOptionId(nonSmoking);
        const initialPax: Record<number, number> = {};
        rd.passengerTypes.forEach((pt) => {
          initialPax[pt.passengerTypeId] = pt.code === 'ADULT' ? 1 : 0;
        });
        setPaxCounts(initialPax);

        const nyc = cityList.find((c) => c.cityName === 'New York') || null;
        const lhr = cityList.find((c) => c.cityName === 'London') || null;
        setOriginCity(nyc);
        setDestCity(lhr);
      })
      .catch((err) => setError((err as Error).message));
  }, []);

  const maxAdvanceDays = Number(
    refData?.airlinePolicies.find((p) => p.policyKey === 'MaxAdvanceBookingDays')?.policyValue || '365'
  );
  const maxDateStr = (() => {
    const d = new Date();
    d.setDate(d.getDate() + maxAdvanceDays);
    return d.toISOString().split('T')[0];
  })();

  const buildPassengersPayload = (): PassengerCount[] =>
    Object.entries(paxCounts)
      .map(([id, qty]) => ({ passengerTypeId: Number(id), quantity: qty }))
      .filter((p) => p.quantity > 0);

  useEffect(() => {
    if (!selectedOnward) {
      setQuote(null);
      return;
    }
    if (tripType === 'RoundTrip' && !selectedReturn) {
      setQuote(null);
      return;
    }

    const pax = buildPassengersPayload();
    if (pax.length === 0) return;

    flightApi
      .quoteFlights({
        onwardInventoryIds: selectedOnward.legs.map((l) => l.inventoryId),
        returnInventoryIds: tripType === 'RoundTrip' && selectedReturn ? selectedReturn.legs.map((l) => l.inventoryId) : [],
        passengers: pax,
        promotionId: selectedPromotionId,
      })
      .then(setQuote)
      .catch((err) => setError((err as Error).message));
  }, [selectedOnward, selectedReturn, selectedPromotionId, tripType]);

  const resolveInputCity = async (
    query: string,
    currentCity: City | null,
    setCity: (c: City | null) => void,
    setRes: (r: CityResolutionResult | null) => void
  ): Promise<City | null> => {
    if (currentCity && `${currentCity.cityName}` === query.trim()) {
      setRes(null);
      return currentCity;
    }
    const res = await flightApi.resolveCity(query);
    if (res.status === 'Resolved' && res.matchedCity) {
      setCity(res.matchedCity);
      setRes(null);
      return res.matchedCity;
    }
    setCity(null);
    setRes(res);
    return null;
  };

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setCreatedReservation(null);
    setSelectedOnward(null);
    setSelectedReturn(null);
    setSearchResult(null);

    const pax = buildPassengersPayload();
    if (pax.length === 0) {
      setError('Please select at least 1 passenger.');
      return;
    }

    if (tripType === 'RoundTrip' && returnDate < departureDate) {
      setError('Return departure date cannot be earlier than onward departure date.');
      return;
    }

    setSearching(true);
    try {
      const resolvedOrigin = await resolveInputCity(originQuery, originCity, setOriginCity, setOriginResolution);
      const resolvedDest = await resolveInputCity(destQuery, destCity, setDestCity, setDestResolution);

      if (!resolvedOrigin || !resolvedDest) {
        setSearching(false);
        return;
      }

      if (resolvedOrigin.cityId === resolvedDest.cityId) {
        setError('Origin city and destination city cannot be the same.');
        setSearching(false);
        return;
      }

      const res = await flightApi.searchFlights({
        originCityId: resolvedOrigin.cityId,
        destinationCityId: resolvedDest.cityId,
        cabinClassId,
        smokingOptionId,
        tripType,
        departureDate,
        departureDateEnd: useDateRange ? departureDateEnd : null,
        returnDate: tripType === 'RoundTrip' ? returnDate : null,
        returnDateEnd: tripType === 'RoundTrip' && useDateRange ? returnDateEnd : null,
        passengers: pax,
      });
      setSearchResult(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSearching(false);
    }
  };

  const handleReserve = async (action: 'block' | 'buy') => {
    if (!selectedOnward) return;
    setError(null);
    setBookingBusy(true);
    try {
      const payload = {
        tripType,
        onwardInventoryIds: selectedOnward.legs.map((l) => l.inventoryId),
        returnInventoryIds: tripType === 'RoundTrip' && selectedReturn ? selectedReturn.legs.map((l) => l.inventoryId) : [],
        passengers: buildPassengersPayload(),
        promotionId: selectedPromotionId,
        cardNumber: cardNumber.trim() || null,
      };
      const res =
        action === 'block'
          ? await reservationApi.blockTicket(payload)
          : await reservationApi.buyTicket(payload);
      setCreatedReservation(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBookingBusy(false);
    }
  };

  const renderResolutionBox = (
    label: string,
    res: CityResolutionResult | null,
    onPick: (c: City) => void
  ) => {
    if (!res) return null;
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 space-y-2">
        <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          {res.status === 'Ambiguous'
            ? `Multiple cities match "${res.query}" for ${label}. Please select one:`
            : `"${res.query}" (${label}) is not directly served. ${
                res.knownCoordinates ? 'Nearest served cities:' : 'Please choose a served city:'
              }`}
        </div>
        <div className="flex flex-wrap gap-2">
          {res.status === 'Ambiguous' &&
            res.ambiguousCandidates.map((c) => (
              <button
                key={c.cityId}
                type="button"
                onClick={() => onPick(c)}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#123524] hover:bg-[#faf4e4]"
              >
                {c.cityName}, {c.region} ({c.country})
              </button>
            ))}
          {res.status === 'NotServed' &&
            res.nearestCities.map((n) => (
              <button
                key={n.city.cityId}
                type="button"
                onClick={() => onPick(n.city)}
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#123524] hover:bg-[#faf4e4]"
              >
                {n.city.cityName}, {n.city.region}
                {n.distanceMiles > 0 ? ` (${n.distanceMiles} mi / ${n.distanceKm} km away)` : ''}
              </button>
            ))}
        </div>
      </div>
    );
  };

  const renderItineraryTable = (
    title: string,
    options: ItineraryOption[],
    hasDirect: boolean,
    selected: ItineraryOption | null,
    onSelect: (opt: ItineraryOption) => void
  ) => (
    <div className="jetly-card rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold text-[#123524]">{title}</h3>
          {!hasDirect && options.length > 0 && (
            <p className="text-xs text-[#9c7e32] font-semibold mt-0.5">
              No direct operational flights found — showing connecting transfer itineraries (SRS 3.3.3)
            </p>
          )}
        </div>
        <span className="text-xs text-[#646159] font-medium">{options.length} option(s) available</span>
      </div>

      {options.length === 0 ? (
        <div className="rounded-xl bg-[#faf8f3] border border-[#ece5d5] p-6 text-center text-sm text-[#61645d]">
          No flights with enough available seats matched your criteria. Try enabling a date range or changing cabin class.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ece5d5] text-xs uppercase tracking-wider text-[#6d6a61]">
                <th className="py-2.5 pr-3">Select</th>
                <th className="py-2.5 pr-3">Flight(s)</th>
                <th className="py-2.5 pr-3">Date</th>
                <th className="py-2.5 pr-3">Departure (Local)</th>
                <th className="py-2.5 pr-3">Arrival (Local)</th>
                <th className="py-2.5 pr-3">Duration</th>
                <th className="py-2.5 pr-3">Seats</th>
                <th className="py-2.5 text-right">Total Fare</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f2ecdf]">
              {options.map((opt) => {
                const isSelected = selected?.itineraryKey === opt.itineraryKey;
                const firstLeg = opt.legs[0];
                const lastLeg = opt.legs[opt.legs.length - 1];
                return (
                  <tr
                    key={opt.itineraryKey}
                    onClick={() => onSelect(opt)}
                    className={`cursor-pointer transition ${
                      isSelected ? 'bg-[#f7f1e1]' : 'hover:bg-[#faf8f3]'
                    }`}
                  >
                    <td className="py-3.5 pr-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => onSelect(opt)}
                        className="w-4 h-4 accent-[#123524]"
                      />
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-bold text-[#123524]">
                        {opt.legs.map((l) => l.flightNumber).join(' + ')}
                      </div>
                      <div className="text-xs text-[#6e6b62]">
                        {firstLeg.originCityName} &rarr; {lastLeg.destinationCityName}
                      </div>
                      {opt.isTransfer && (
                        <span className="inline-block mt-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-semibold">
                          Transfer via {opt.stopoverCities.join(', ')}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 pr-3 text-xs font-medium text-[#3b433c]">
                      {formatDateOnly(firstLeg.flightDate)}
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-[#123524]">{formatTimeOnly(firstLeg.originLocalDeparture)}</div>
                      <div className="text-[11px] text-[#757268]">{firstLeg.originCityName}</div>
                    </td>
                    <td className="py-3.5 pr-3">
                      <div className="font-semibold text-[#123524]">{formatTimeOnly(lastLeg.destinationLocalArrival)}</div>
                      <div className="text-[11px] text-[#757268]">{lastLeg.destinationCityName}</div>
                    </td>
                    <td className="py-3.5 pr-3 text-xs font-medium text-[#474e48]">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#9c7e32]" />
                        {formatDuration(opt.totalDurationMinutes)}
                      </span>
                    </td>
                    <td className="py-3.5 pr-3 text-xs font-semibold text-[#123524]">
                      {opt.minAvailableSeats} left
                    </td>
                    <td className="py-3.5 text-right font-bold text-[#9c7e32]">
                      {formatCurrency(opt.totalFare)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  return (
    <div>
      <section className="jetly-poster-band">
        <div className="jetly-page-container space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Jetly Flight Availability</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123524]">Book Your Flight</h1>
          </div>

          <form onSubmit={handleSearch} className="jetly-card rounded-2xl p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#efe8d8] pb-3">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setTripType('OneWay')}
                  className={`pb-2 text-sm font-bold border-b-2 transition ${
                    tripType === 'OneWay' ? 'border-[#9c7e32] text-[#123524]' : 'border-transparent text-[#757268]'
                  }`}
                >
                  One Way
                </button>
                <button
                  type="button"
                  onClick={() => setTripType('RoundTrip')}
                  className={`pb-2 text-sm font-bold border-b-2 transition ${
                    tripType === 'RoundTrip' ? 'border-[#9c7e32] text-[#123524]' : 'border-transparent text-[#757268]'
                  }`}
                >
                  Round Trip
                </button>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#3f4941] cursor-pointer">
                <input
                  type="checkbox"
                  checked={useDateRange}
                  onChange={(e) => setUseDateRange(e.target.checked)}
                  className="accent-[#123524]"
                />
                Search Date Range
              </label>
            </div>

            <div className="grid md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#3f4941] mb-1">
                  Origin City (try &ldquo;Springfield&rdquo; or &ldquo;Boston&rdquo;)
                </label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#9c7e32] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={originQuery}
                    onChange={(e) => {
                      setOriginQuery(e.target.value);
                      setOriginCity(null);
                    }}
                    list="served-cities-list"
                    placeholder="City name"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                    required
                  />
                </div>
              </div>

              <div className="md:col-span-1 flex justify-center">
                <button
                  type="button"
                  onClick={() => {
                    setOriginQuery(destQuery);
                    setDestQuery(originQuery);
                    setOriginCity(destCity);
                    setDestCity(originCity);
                  }}
                  className="p-2.5 rounded-full border border-[#ded5c1] hover:bg-[#f4efe4] text-[#123524]"
                  title="Swap cities"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#3f4941] mb-1">Destination City</label>
                <div className="relative">
                  <Compass className="w-4 h-4 text-[#9c7e32] absolute left-3 top-3" />
                  <input
                    type="text"
                    value={destQuery}
                    onChange={(e) => {
                      setDestQuery(e.target.value);
                      setDestCity(null);
                    }}
                    list="served-cities-list"
                    placeholder="City name"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                    required
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-xs font-semibold text-[#3f4941] mb-1">Cabin Class</label>
                <select
                  value={cabinClassId}
                  onChange={(e) => setCabinClassId(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm bg-white"
                >
                  {refData?.cabinClasses.map((c) => (
                    <option key={c.cabinClassId} value={c.cabinClassId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-[#3f4941] mb-1">Smoking Preference</label>
                <select
                  value={smokingOptionId}
                  onChange={(e) => setSmokingOptionId(Number(e.target.value))}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm bg-white"
                >
                  {refData?.smokingOptions.map((s) => (
                    <option key={s.smokingOptionId} value={s.smokingOptionId}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <datalist id="served-cities-list">
              {cities.map((c) => (
                <option key={c.cityId} value={c.cityName}>
                  {c.cityName}, {c.region} ({c.country})
                </option>
              ))}
            </datalist>

            <div className="grid md:grid-cols-12 gap-4 items-end">
              <div className={useDateRange ? 'md:col-span-2' : 'md:col-span-3'}>
                <label className="block text-xs font-semibold text-[#3f4941] mb-1">Departure Date</label>
                <input
                  type="date"
                  min={todayStr}
                  max={maxDateStr}
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                  required
                />
              </div>

              {useDateRange && (
                <div className="md:col-span-2">
                  <label className="block text-xs font-semibold text-[#3f4941] mb-1">Departure Range End</label>
                  <input
                    type="date"
                    min={departureDate}
                    max={maxDateStr}
                    value={departureDateEnd}
                    onChange={(e) => setDepartureDateEnd(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                    required
                  />
                </div>
              )}

              {tripType === 'RoundTrip' && (
                <>
                  <div className={useDateRange ? 'md:col-span-2' : 'md:col-span-3'}>
                    <label className="block text-xs font-semibold text-[#3f4941] mb-1">Return Date</label>
                    <input
                      type="date"
                      min={departureDate}
                      max={maxDateStr}
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                      required
                    />
                  </div>
                  {useDateRange && (
                    <div className="md:col-span-2">
                      <label className="block text-xs font-semibold text-[#3f4941] mb-1">Return Range End</label>
                      <input
                        type="date"
                        min={returnDate}
                        max={maxDateStr}
                        value={returnDateEnd}
                        onChange={(e) => setReturnDateEnd(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                        required
                      />
                    </div>
                  )}
                </>
              )}

              <div className="md:col-span-4 flex flex-wrap gap-2">
                {refData?.passengerTypes.map((pt) => (
                  <div key={pt.passengerTypeId} className="flex-1 min-w-[85px]">
                    <label className="block text-[11px] font-semibold text-[#3f4941] mb-1">
                      {pt.name} ({pt.fareMultiplier}x)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={9}
                      value={paxCounts[pt.passengerTypeId] ?? 0}
                      onChange={(e) =>
                        setPaxCounts({ ...paxCounts, [pt.passengerTypeId]: Math.max(0, Number(e.target.value)) })
                      }
                      className="w-full px-3 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
                    />
                  </div>
                ))}
              </div>

              <div className="md:col-span-2 md:ml-auto">
                <button
                  type="submit"
                  disabled={searching}
                  className="w-full px-5 py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" />
                  {searching ? 'Searching...' : 'Search Flights'}
                </button>
              </div>
            </div>

            {renderResolutionBox('Origin', originResolution, (c) => {
              setOriginCity(c);
              setOriginQuery(c.cityName);
              setOriginResolution(null);
            })}
            {renderResolutionBox('Destination', destResolution, (c) => {
              setDestCity(c);
              setDestQuery(c.cityName);
              setDestResolution(null);
            })}
          </form>
        </div>
      </section>

      <section className="jetly-page-container py-6 space-y-5">
        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 text-sm font-medium text-rose-800">
            {error}
          </div>
        )}

        {createdReservation && (
          <div className="jetly-card rounded-2xl p-6 border-2 border-[#123524] bg-emerald-50/60 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#123524]" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#123524]">
                    {createdReservation.status === 'Blocked'
                      ? 'Ticket Blocked Successfully'
                      : 'Ticket Purchased & Confirmed'}
                  </h3>
                  <p className="text-xs text-[#4b564e]">
                    {createdReservation.status === 'Blocked'
                      ? `Confirm before ${formatDateOnly(createdReservation.confirmByDate || '')}. A reminder is scheduled 3 weeks prior to departure.`
                      : `Your SkyMiles account gained ${createdReservation.skyMilesChanged || 0} miles.`}
                  </p>
                </div>
              </div>
              <StatusBadge status={createdReservation.status} />
            </div>

            <div className="grid sm:grid-cols-3 gap-4 bg-white rounded-xl p-4 border border-[#e5dcc9]">
              <div>
                <span className="text-[11px] text-[#706d64] uppercase font-semibold">Reference Number</span>
                <p className="text-lg font-bold text-[#123524]">
                  {createdReservation.confirmationNumber || createdReservation.blockingNumber}
                </p>
              </div>
              <div>
                <span className="text-[11px] text-[#706d64] uppercase font-semibold">Total Amount</span>
                <p className="text-lg font-bold text-[#9c7e32]">{formatCurrency(createdReservation.totalAmount)}</p>
              </div>
              <div className="flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => navigate('/my-bookings')}
                  className="px-5 py-2.5 rounded-full jetly-green-btn text-xs font-bold uppercase tracking-wider"
                >
                  Go to My Bookings
                </button>
              </div>
            </div>
          </div>
        )}

        {searchResult && (
          <div className="space-y-6">
            {renderItineraryTable(
              'Onward Available Flights',
              searchResult.onwardOptions,
              searchResult.hasDirectOnward,
              selectedOnward,
              setSelectedOnward
            )}

            {tripType === 'RoundTrip' &&
              renderItineraryTable(
                'Return Available Flights',
                searchResult.returnOptions,
                searchResult.hasDirectReturn,
                selectedReturn,
                setSelectedReturn
              )}

            {quote && (
              <div className="jetly-card rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe8d8] pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Fare &amp; Policy Summary</p>
                    <h3 className="font-display text-2xl font-bold text-[#123524]">Complete Your Reservation</h3>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#123524] bg-[#f4efe4] px-3.5 py-2 rounded-full">
                    <Sparkles className="w-4 h-4 text-[#9c7e32]" />
                    Earn +{quote.estimatedSkyMiles} SkyMiles upon purchase
                  </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#3f4941] mb-1.5">
                        <Tag className="w-3.5 h-3.5 inline mr-1 text-[#9c7e32]" />
                        Apply Active Promotion (Optional)
                      </label>
                      <select
                        value={selectedPromotionId ?? ''}
                        onChange={(e) => setSelectedPromotionId(e.target.value ? Number(e.target.value) : null)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#ded5c1] text-sm bg-white"
                      >
                        <option value="">No promotion applied</option>
                        {searchResult.activePromotions.map((p) => (
                          <option key={p.promotionId} value={p.promotionId}>
                            {p.description} ({p.discountPercent}% OFF)
                          </option>
                        ))}
                      </select>
                    </div>

                    <CancellationPolicyTable policies={quote.cancellationPolicies} />
                  </div>

                  <div className="lg:col-span-5 rounded-2xl bg-[#faf8f3] border border-[#e6decb] p-5 space-y-4">
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between text-[#5b5e57]">
                        <span>Passengers</span>
                        <span className="font-semibold text-[#123524]">{quote.totalPassengers}</span>
                      </div>
                      <div className="flex justify-between text-[#5b5e57]">
                        <span>Subtotal</span>
                        <span>{formatCurrency(quote.subtotal)}</span>
                      </div>
                      {quote.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-700 font-medium">
                          <span>Promotion Discount ({quote.discountPercent}%)</span>
                          <span>-{formatCurrency(quote.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-lg font-bold text-[#123524] pt-2 border-t border-[#e5dcc9]">
                        <span>Total Price</span>
                        <span className="text-[#9c7e32]">{formatCurrency(quote.totalAmount)}</span>
                      </div>
                    </div>

                    {!isAuthenticated || !isCustomer ? (
                      <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-2.5">
                        <p className="text-xs font-semibold text-amber-900">
                          Guests can only check availability. Please sign in or register a customer account to block or purchase tickets.
                        </p>
                        <Link
                          to="/login"
                          className="w-full py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                        >
                          <Plane className="w-4 h-4" />
                          Sign In / Register to Book
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-semibold text-[#3f4941] mb-1">
                            <CreditCard className="w-3.5 h-3.5 inline mr-1 text-[#9c7e32]" />
                            Credit Card Number (optional — defaults to Preferred Card)
                          </label>
                          <input
                            type="text"
                            value={cardNumber}
                            onChange={(e) => setCardNumber(e.target.value)}
                            placeholder="Leave blank to use saved card"
                            maxLength={19}
                            className="w-full px-3.5 py-2 rounded-xl border border-[#ded5c1] bg-white text-sm"
                          />
                        </div>

                        {quote.blockRestrictionReason && (
                          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900">
                            {quote.blockRestrictionReason}
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={!quote.canBlock || bookingBusy}
                            onClick={() => handleReserve('block')}
                            className="py-3 rounded-full border border-[#9c7e32] text-[#8d7128] text-xs font-bold uppercase tracking-wider hover:bg-[#faf0d7] disabled:opacity-45 disabled:cursor-not-allowed transition"
                          >
                            Block Free Hold
                          </button>
                          <button
                            type="button"
                            disabled={bookingBusy}
                            onClick={() => handleReserve('buy')}
                            className="py-3 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider"
                          >
                            {bookingBusy ? 'Processing...' : 'Buy Now'}
                          </button>
                        </div>

                        {quote.canBlock && quote.confirmByDate && (
                          <p className="text-[11px] text-[#5e625b] text-center">
                            Block at $0 now. Final confirmation required before{' '}
                            <strong>{formatDateOnly(quote.confirmByDate)}</strong>.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
