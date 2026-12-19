/**
 * Core flight search, city disambiguation, itinerary selection, fare quote, hold, checkout,
 * and guest-to-member draft restoration page.
 */
import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import {
  AlertTriangle,
  ArrowRightLeft,
  CheckCircle2,
  Clock,
  Compass,
  CreditCard,
  MapPin,
  Plane,
  Search,
  Sparkles,
  Tag,
  Ticket,
} from 'lucide-react';
import { toast } from 'sonner';
import { CancellationPolicyTable } from '../components/CancellationPolicyTable';
import { ETicketModal } from '../components/ETicketModal';
import { HoldCountdown } from '../components/HoldCountdown';
import { PaymentCardForm } from '../components/PaymentCardForm';
import { StatusBadge } from '../components/StatusBadge';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { flightApi } from '../services/flightApi';
import { reservationApi } from '../services/reservationApi';
import {
  clearPendingBooking,
  PendingBookingDraft,
  readPendingBooking,
  savePendingBooking,
} from '../utils/pendingBooking';
import {
  City,
  CityResolutionResult,
  FlightLegOption,
  FlightQuoteResponse,
  FlightSearchResponse,
  ItineraryOption,
  PassengerCount,
  PaymentCardInput,
  ReferenceData,
  ReservationDetail,
} from '../types';
import { formatCurrency, formatDateOnly, formatDuration, formatTimeOnly } from '../utils/formatters';

function getLayoverMinutes(prevLeg: FlightLegOption, nextLeg: FlightLegOption): number {
  const arrUtc = prevLeg.currentArrivalUtc || prevLeg.scheduledArrivalUtc;
  const depUtc = nextLeg.currentDepartureUtc || nextLeg.scheduledDepartureUtc;
  const diff = new Date(depUtc).getTime() - new Date(arrUtc).getTime();
  return Number.isFinite(diff) && diff > 0 ? Math.round(diff / 60000) : 0;
}

export const BookingSearchPage: React.FC = () => {
  const { user, isAuthenticated, isCustomer, refreshUser } = useAuth();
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

  const [searching, setSearching] = useState(false);
  const [bookingBusy, setBookingBusy] = useState(false);
  const [paymentBusy, setPaymentBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkoutHold, setCheckoutHold] = useState<ReservationDetail | null>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);
  const [createdReservation, setCreatedReservation] = useState<ReservationDetail | null>(null);
  const [eTicketTarget, setETicketTarget] = useState<ReservationDetail | null>(null);
  const pendingDraftRef = useRef<PendingBookingDraft | null>(readPendingBooking());
  const summaryRef = useRef<HTMLDivElement | null>(null);
  const shouldScrollToSummary = useRef(false);
  const restoredToastShown = useRef(false);

  const persistCurrentDraft = () => {
    if (!searchResult || !selectedOnward) return;
    savePendingBooking({
      originQuery,
      destQuery,
      originCity,
      destCity,
      tripType,
      useDateRange,
      departureDate,
      departureDateEnd,
      returnDate,
      returnDateEnd,
      cabinClassId,
      smokingOptionId,
      paxCounts,
      searchResult,
      selectedOnward,
      selectedReturn,
      selectedPromotionId,
    });
  };

  useEffect(() => {
    const pending = pendingDraftRef.current;
    if (pending) {
      setOriginQuery(pending.originQuery);
      setDestQuery(pending.destQuery);
      setOriginCity(pending.originCity);
      setDestCity(pending.destCity);
      setTripType(pending.tripType);
      setUseDateRange(pending.useDateRange);
      setDepartureDate(pending.departureDate);
      setDepartureDateEnd(pending.departureDateEnd);
      setReturnDate(pending.returnDate);
      setReturnDateEnd(pending.returnDateEnd);
      setCabinClassId(pending.cabinClassId);
      setSmokingOptionId(pending.smokingOptionId);
      setPaxCounts(pending.paxCounts);
      setSearchResult(pending.searchResult);
      setSelectedOnward(pending.selectedOnward);
      setSelectedReturn(pending.selectedReturn);
      setSelectedPromotionId(pending.selectedPromotionId);
    }

    Promise.all([flightApi.getReferenceData(), flightApi.getCities()])
      .then(([rd, cityList]) => {
        setRefData(rd);
        setCities(cityList);
        if (!pending) {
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
        }
      })
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(() => {
    if ((!isAuthenticated || !isCustomer) && searchResult && selectedOnward) {
      persistCurrentDraft();
    } else if ((!isAuthenticated || !isCustomer) && searchResult && !selectedOnward) {
      clearPendingBooking();
    }
  }, [
    isAuthenticated,
    isCustomer,
    originQuery,
    destQuery,
    originCity,
    destCity,
    tripType,
    useDateRange,
    departureDate,
    departureDateEnd,
    returnDate,
    returnDateEnd,
    cabinClassId,
    smokingOptionId,
    paxCounts,
    searchResult,
    selectedOnward,
    selectedReturn,
    selectedPromotionId,
  ]);

  // Clear the saved guest draft only after Customer auth and quote recalculation finish.
  useEffect(() => {
    if (isAuthenticated && isCustomer && pendingDraftRef.current && quote) {
      pendingDraftRef.current = null;
      clearPendingBooking();
      shouldScrollToSummary.current = true;
      if (!restoredToastShown.current) {
        restoredToastShown.current = true;
        toast.success('Restored your selected flight. Ready to complete booking.');
      }
    }
  }, [isAuthenticated, isCustomer, quote]);

  useEffect(() => {
    if (quote && shouldScrollToSummary.current) {
      shouldScrollToSummary.current = false;
      summaryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [quote]);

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
  }, [selectedOnward, selectedReturn, selectedPromotionId, tripType, paxCounts]);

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
    pendingDraftRef.current = null;
    clearPendingBooking();
    setError(null);
    setCreatedReservation(null);
    setCheckoutHold(null);
    setCheckoutError(null);
    setSelectedOnward(null);
    setSelectedReturn(null);
    setSearchResult(null);

    const pax = buildPassengersPayload();
    if (pax.length === 0) {
      const msg = 'Please select at least 1 passenger.';
      setError(msg);
      toast.error(msg);
      return;
    }

    if (tripType === 'RoundTrip' && returnDate < departureDate) {
      const msg = 'Return departure date cannot be earlier than onward departure date.';
      setError(msg);
      toast.error(msg);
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
        const msg = 'Origin city and destination city cannot be the same.';
        setError(msg);
        toast.error(msg);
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
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setSearching(false);
    }
  };

  const handleCreateHold = async (forCheckout: boolean) => {
    if (!selectedOnward) return;
    clearPendingBooking();
    setError(null);
    setCheckoutError(null);
    setCreatedReservation(null);
    setBookingBusy(true);
    try {
      const held = await reservationApi.blockTicket({
        tripType,
        onwardInventoryIds: selectedOnward.legs.map((l) => l.inventoryId),
        returnInventoryIds: tripType === 'RoundTrip' && selectedReturn ? selectedReturn.legs.map((l) => l.inventoryId) : [],
        passengers: buildPassengersPayload(),
        promotionId: selectedPromotionId,
        forCheckout,
      });
      if (forCheckout) {
        setCheckoutHold(held);
        toast.info(`Seats reserved (${held.blockingNumber}). Complete payment before hold expires.`);
      } else {
        setCreatedReservation(held);
        toast.success(`Seats held (${held.blockingNumber}). No ticket issued until paid.`);
      }
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setBookingBusy(false);
    }
  };

  const handlePayCheckoutHold = async (payment: PaymentCardInput, idempotencyKey: string) => {
    if (!checkoutHold?.blockingNumber) return;
    setCheckoutError(null);
    setPaymentBusy(true);
    try {
      const paid = await reservationApi.payTicket({
        reservationCode: checkoutHold.blockingNumber,
        idempotencyKey,
        payment,
      });
      setCheckoutHold(null);
      setCreatedReservation(paid);
      await refreshUser();
      toast.success(`Payment succeeded! E-Ticket issued: ${paid.ticketNumber}`);
    } catch (err) {
      const msg = (err as Error).message;
      setCheckoutError(msg);
      toast.error(msg);
      if (checkoutHold.blockingNumber) {
        reservationApi
          .getStatusByCode(checkoutHold.blockingNumber)
          .then(setCheckoutHold)
          .catch(() => {});
      }
      throw err;
    } finally {
      setPaymentBusy(false);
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
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#103222] hover:bg-[#FAF4E4]"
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
                className="px-3 py-1.5 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-[#103222] hover:bg-[#FAF4E4]"
              >
                {n.city.cityName}, {n.city.region}
                {n.distanceMiles > 0 ? ` (${n.distanceMiles} mi / ${n.distanceKm} km away)` : ''}
              </button>
            ))}
        </div>
      </div>
    );
  };

  const renderItineraryCards = (
    title: string,
    options: ItineraryOption[],
    hasDirect: boolean,
    selected: ItineraryOption | null,
    onSelect: (opt: ItineraryOption) => void
  ) => (
    <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xl font-bold text-[#103222]">{title}</h3>
          {!hasDirect && options.length > 0 && (
            <p className="text-xs text-[#9A7B2C] font-semibold mt-0.5">
              No direct flights on this route — showing verified connecting itineraries
            </p>
          )}
        </div>
        <span className="font-mono-num text-xs text-[#5C5B52] font-medium">
          {options.length} option{options.length === 1 ? '' : 's'}
        </span>
      </div>

      {options.length === 0 ? (
        <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-6 text-center text-sm text-[#5C5B52]">
          No flights with enough available seats matched your criteria. Try enabling a date range or changing cabin class.
        </div>
      ) : (
        <div className="space-y-3">
          {options.map((opt) => {
            const isSelected = selected?.itineraryKey === opt.itineraryKey;
            const firstLeg = opt.legs[0];
            const hasDelay = opt.legs.some((l) => l.hasLastMinuteChange || l.status === 'Delayed');

            return (
              <motion.div
                key={opt.itineraryKey}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1] }}
                onClick={() => onSelect(opt)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelect(opt);
                  }
                }}
                aria-pressed={isSelected}
                className={`rounded-2xl border p-4 sm:p-5 cursor-pointer transition-all ${
                  isSelected
                    ? 'border-[#9A7B2C] bg-[#FBF6E8] ring-2 ring-[#9A7B2C]/30 shadow-md'
                    : 'border-[#E6DEC8] bg-white hover:border-[#C7B37C] hover:bg-[#FCFBF7]'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-[#EFE8D8]">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => onSelect(opt)}
                      aria-label={`Select itinerary ${opt.legs.map((l) => l.flightNumber).join(' + ')}`}
                      className="w-5 h-5 accent-[#0E2D1F]"
                    />
                    <span className="font-mono-num font-bold text-base text-[#0E2D1F]">
                      {opt.legs.map((l) => l.flightNumber).join(' + ')}
                    </span>
                    <span className="font-mono-num text-sm text-[#4C534B]">
                      {formatDateOnly(firstLeg.flightDate)}
                    </span>
                    {opt.isTransfer ? (
                      <span className="px-3 py-1 rounded-full bg-[#FEF3C7] border border-[#E5C068] text-[#78350F] text-xs font-semibold">
                        Transfer via {opt.stopoverCities.join(', ')}
                      </span>
                    ) : (
                      <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-300 text-emerald-950 text-xs font-semibold">
                        Non-stop
                      </span>
                    )}
                    {hasDelay && <StatusBadge status="Delayed" />}
                  </div>

                  <div className="flex items-center gap-4 ml-auto">
                    <div className="text-right">
                      <div className="font-mono-num text-xl font-bold text-[#745815]">
                        {formatCurrency(opt.totalFare)}
                      </div>
                      <div className="font-mono-num text-xs text-[#4C534B]">
                        {opt.minAvailableSeats} seat{opt.minAvailableSeats === 1 ? '' : 's'} left
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 space-y-3.5">
                  {opt.legs.map((leg, idx) => {
                    const depDisplay = formatTimeOnly(leg.originLocalCurrentDeparture || leg.originLocalDeparture);
                    const arrDisplay = formatTimeOnly(leg.destinationLocalCurrentArrival || leg.destinationLocalArrival);
                    const legChanged = leg.hasLastMinuteChange || leg.status === 'Delayed';

                    return (
                      <div key={leg.inventoryId} className="space-y-2.5">
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                          <div className="sm:col-span-4">
                            <div className="flex items-baseline gap-2">
                              <span className="font-mono-num text-lg sm:text-xl font-bold text-[#0E2D1F]">{depDisplay}</span>
                              {legChanged && leg.originLocalCurrentDeparture && (
                                <span className="font-mono-num text-xs line-through text-[#6E6B62]">
                                  {formatTimeOnly(leg.originLocalDeparture)}
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-semibold text-[#183024]">
                              {leg.originCityName}, {leg.originRegion}
                            </div>
                            <div className="font-mono-num text-xs text-[#4C534B]">{leg.originTimeZone} (Local)</div>
                          </div>

                          <div className="sm:col-span-4 flex flex-col items-center text-center">
                            <div className="font-mono-num text-xs font-bold text-[#745815]">
                              {leg.flightNumber} &bull; {formatDuration(leg.durationMinutes)}
                            </div>
                            <div className="w-full flex items-center gap-1.5 my-1.5">
                              <span className="w-2 h-2 rounded-full bg-[#0E2D1F] shrink-0" />
                              <div className="h-[1.5px] flex-1 bg-[#D8CEB4]" />
                              <Plane className="w-4 h-4 text-[#745815] shrink-0" />
                              <div className="h-[1.5px] flex-1 bg-[#D8CEB4]" />
                              <span className="w-2 h-2 rounded-full bg-[#745815] shrink-0" />
                            </div>
                            <div className="text-xs text-[#4C534B] font-medium">
                              {leg.cabinClassName} &bull; {leg.smokingOptionName}
                            </div>
                          </div>

                          <div className="sm:col-span-4 sm:text-right">
                            <div className="flex items-baseline sm:justify-end gap-2">
                              <span className="font-mono-num text-lg sm:text-xl font-bold text-[#0E2D1F]">{arrDisplay}</span>
                              {legChanged && leg.destinationLocalCurrentArrival && (
                                <span className="font-mono-num text-xs line-through text-[#6E6B62]">
                                  {formatTimeOnly(leg.destinationLocalArrival)}
                                </span>
                              )}
                            </div>
                            <div className="text-sm font-semibold text-[#183024]">
                              {leg.destinationCityName}, {leg.destinationRegion}
                            </div>
                            <div className="font-mono-num text-xs text-[#4C534B]">{leg.destinationTimeZone} (Local)</div>
                          </div>
                        </div>

                        {idx < opt.legs.length - 1 && (
                          <div className="rounded-xl bg-[#EFE9DA]/85 border border-[#DFD5BC] px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-sm text-[#745815]">
                            <span className="inline-flex items-center gap-2 font-semibold">
                              <Clock className="w-4 h-4 text-[#745815]" />
                              Connection in {leg.destinationCityName}
                            </span>
                            <span className="font-mono-num font-bold">
                              Layover: {formatDuration(getLayoverMinutes(leg, opt.legs[idx + 1]))}
                            </span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                <div className="mt-4 pt-3 border-t border-[#EFE9DA] flex flex-wrap items-center justify-between gap-2 text-sm text-[#4C534B]">
                  <span className="inline-flex items-center gap-1.5 font-mono-num">
                    <Clock className="w-4 h-4 text-[#745815]" />
                    Total duration: {formatDuration(opt.totalDurationMinutes)} &bull; {opt.totalDistanceMiles} mi
                  </span>
                  <span className={`font-bold ${isSelected ? 'text-[#745815]' : 'text-[#0E2D1F]'}`}>
                    {isSelected ? 'Selected Itinerary' : 'Click to Select'}
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );

  return (
    <div>
      <section className="jetly-poster-band">
        <div className="jetly-page-container space-y-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Jetly Flight Availability</p>
            <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">Book Your Flight</h1>
          </div>

          <form onSubmit={handleSearch} className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE8D8] pb-3">
              <div className="flex items-center gap-6">
                <button
                  type="button"
                  onClick={() => setTripType('OneWay')}
                  className={`pb-2 text-base font-bold border-b-2 transition-colors ${
                    tripType === 'OneWay' ? 'border-[#745815] text-[#0E2D1F]' : 'border-transparent text-[#5C5B52]'
                  }`}
                >
                  One Way
                </button>
                <button
                  type="button"
                  onClick={() => setTripType('RoundTrip')}
                  className={`pb-2 text-base font-bold border-b-2 transition-colors ${
                    tripType === 'RoundTrip' ? 'border-[#745815] text-[#0E2D1F]' : 'border-transparent text-[#5C5B52]'
                  }`}
                >
                  Round Trip
                </button>
              </div>
              <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-[#2E3830] cursor-pointer min-h-[36px]">
                <input
                  type="checkbox"
                  checked={useDateRange}
                  onChange={(e) => setUseDateRange(e.target.checked)}
                  className="w-4 h-4 accent-[#0E2D1F]"
                />
                Search Date Range
              </label>
            </div>

            <div className="grid md:grid-cols-12 gap-4 items-end">
              <div className="md:col-span-3">
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Origin City</label>
                <div className="relative">
                  <MapPin className="w-4 h-4 text-[#745815] absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={originQuery}
                    onChange={(e) => {
                      setOriginQuery(e.target.value);
                      setOriginCity(null);
                    }}
                    list="served-cities-list"
                    placeholder="City or hub name"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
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
                  className="p-2.5 min-w-[44px] min-h-[44px] rounded-full border border-[#D8CEB4] hover:bg-[#EFE9DA] text-[#0E2D1F] inline-flex items-center justify-center transition-colors"
                  aria-label="Swap origin and destination cities"
                  title="Swap cities"
                >
                  <ArrowRightLeft className="w-4 h-4" />
                </button>
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Destination City</label>
                <div className="relative">
                  <Compass className="w-4 h-4 text-[#745815] absolute left-3.5 top-3.5" />
                  <input
                    type="text"
                    value={destQuery}
                    onChange={(e) => {
                      setDestQuery(e.target.value);
                      setDestCity(null);
                    }}
                    list="served-cities-list"
                    placeholder="City or hub name"
                    className="w-full pl-10 pr-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                    required
                  />
                </div>
              </div>

              <div className="md:col-span-3">
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Cabin Class</label>
                <select
                  value={cabinClassId}
                  onChange={(e) => setCabinClassId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                >
                  {refData?.cabinClasses.map((c) => (
                    <option key={c.cabinClassId} value={c.cabinClassId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Smoking Preference</label>
                <select
                  value={smokingOptionId}
                  onChange={(e) => setSmokingOptionId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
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
                <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Departure Date</label>
                <input
                  type="date"
                  min={todayStr}
                  max={maxDateStr}
                  value={departureDate}
                  onChange={(e) => setDepartureDate(e.target.value)}
                  className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                  required
                />
              </div>

              {useDateRange && (
                <div className="md:col-span-2">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Departure Range End</label>
                  <input
                    type="date"
                    min={departureDate}
                    max={maxDateStr}
                    value={departureDateEnd}
                    onChange={(e) => setDepartureDateEnd(e.target.value)}
                    className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                    required
                  />
                </div>
              )}

              {tripType === 'RoundTrip' && (
                <>
                  <div className={useDateRange ? 'md:col-span-2' : 'md:col-span-3'}>
                    <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Return Date</label>
                    <input
                      type="date"
                      min={departureDate}
                      max={maxDateStr}
                      value={returnDate}
                      onChange={(e) => setReturnDate(e.target.value)}
                      className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                      required
                    />
                  </div>
                  {useDateRange && (
                    <div className="md:col-span-2">
                      <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Return Range End</label>
                      <input
                        type="date"
                        min={returnDate}
                        max={maxDateStr}
                        value={returnDateEnd}
                        onChange={(e) => setReturnDateEnd(e.target.value)}
                        className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                        required
                      />
                    </div>
                  )}
                </>
              )}

              <div className="md:col-span-4 flex flex-wrap gap-2.5">
                {refData?.passengerTypes.map((pt) => (
                  <div key={pt.passengerTypeId} className="flex-1 min-w-[96px]">
                    <label className="block text-xs font-semibold text-[#2E3830] mb-1.5">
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
                      className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                    />
                  </div>
                ))}
              </div>

              <div className="md:col-span-2 md:ml-auto">
                <button
                  type="submit"
                  disabled={searching}
                  className="w-full px-5 py-3 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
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
          <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 text-sm font-medium text-rose-900">
            {error}
          </div>
        )}

        {searching && (
          <div className="jetly-card rounded-2xl p-6 space-y-4">
            <Skeleton className="h-7 w-56 bg-[#E6DEC8]/60" />
            <Skeleton className="h-32 w-full rounded-2xl bg-[#E6DEC8]/50" />
            <Skeleton className="h-32 w-full rounded-2xl bg-[#E6DEC8]/50" />
          </div>
        )}

        {checkoutHold && (
          <div className="jetly-card rounded-2xl p-6 border-2 border-[#9A7B2C] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8D8] pb-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Secure Airline Checkout</p>
                <h2 className="font-display text-2xl font-bold text-[#103222]">
                  Complete Payment for Hold{' '}
                  <span className="font-mono-num">{checkoutHold.blockingNumber}</span>
                </h2>
                <p className="text-xs text-[#5C5B52] mt-0.5">
                  Not ticketed yet — pay within the hold timer below to issue your e-ticket and earn SkyMiles.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <HoldCountdown
                  expiresAtUtc={checkoutHold.holdExpiresAtUtc}
                  confirmByDate={checkoutHold.confirmByDate}
                />
                <StatusBadge status={checkoutHold.status} />
              </div>
            </div>

            <div className="grid lg:grid-cols-12 gap-6">
              <div className="lg:col-span-5 space-y-4">
                <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DEC8] p-4 space-y-3 text-xs">
                  <div className="font-bold text-[#103222] uppercase tracking-wider">Itinerary Summary</div>
                  {checkoutHold.legs.map((leg) => (
                    <div key={leg.legId} className="flex items-center justify-between gap-2 border-b border-[#EFE8D8] pb-2 last:border-0 last:pb-0">
                      <div>
                        <span className="font-mono-num font-bold text-[#103222]">{leg.flightNumber}</span>{' '}
                        <span>{leg.originCity} &rarr; {leg.destinationCity}</span>
                        <div className="font-mono-num text-[#5C5B52]">
                          {formatDateOnly(leg.flightDate)} &bull; {leg.cabinClassName}
                        </div>
                      </div>
                      <span className="font-mono-num font-bold text-[#9A7B2C]">{formatCurrency(leg.fareAmount)}</span>
                    </div>
                  ))}
                  <div className="pt-2 border-t border-[#E4DCC6] flex justify-between text-base font-bold text-[#0E2D1F]">
                    <span>Total Due (incl. taxes)</span>
                    <span className="font-mono-num text-[#745815]">{formatCurrency(checkoutHold.totalAmount)}</span>
                  </div>
                </div>

                {checkoutHold.payments.length > 0 && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-xs space-y-1">
                    <div className="font-bold text-rose-900">Previous Attempt(s)</div>
                    {checkoutHold.payments.map((p) => (
                      <div key={p.paymentId} className="text-rose-900 font-mono-num text-[11px]">
                        {p.cardBrand || 'Card'} •••• {p.cardLast4} &bull; {p.status}: {p.failureReason || 'Declined'}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="lg:col-span-7">
                <PaymentCardForm
                  amount={checkoutHold.totalAmount}
                  busy={paymentBusy}
                  serverError={checkoutError}
                  defaultCardholderName={user ? `${user.firstName} ${user.lastName}` : ''}
                  onSubmit={handlePayCheckoutHold}
                />
              </div>
            </div>
          </div>
        )}

        {createdReservation && (
          <div className="jetly-card rounded-2xl p-6 border-2 border-[#103222] bg-emerald-50/70 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-6 h-6 text-[#103222]" />
                <div>
                  <h3 className="font-display text-xl font-bold text-[#103222]">
                    {createdReservation.status === 'Blocked'
                      ? 'Seat Hold Created — Payment Required'
                      : 'Payment Succeeded and E-Ticket Issued'}
                  </h3>
                  <p className="text-xs text-[#4B564E]">
                    {createdReservation.status === 'Blocked'
                      ? 'Not Ticketed – Awaiting Payment. No e-ticket or SkyMiles are issued until payment succeeds.'
                      : `Your SkyMiles account gained +${createdReservation.skyMilesChanged || 0} miles.`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {createdReservation.status === 'Blocked' && (
                  <HoldCountdown
                    expiresAtUtc={createdReservation.holdExpiresAtUtc}
                    confirmByDate={createdReservation.confirmByDate}
                  />
                )}
                <StatusBadge status={createdReservation.status} />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-4 bg-white rounded-xl p-4 border border-[#E6DEC8] items-center">
              <div>
                <span className="text-[11px] text-[#706D64] uppercase font-semibold">
                  {createdReservation.status === 'Confirmed' ? 'E-Ticket and PNR' : 'PNR / Hold Code'}
                </span>
                {createdReservation.ticketNumber && (
                  <p className="font-mono-num text-base font-bold text-[#103222]">
                    Ticket: {createdReservation.ticketNumber}
                  </p>
                )}
                <p className="font-mono-num text-sm font-bold text-[#9A7B2C]">
                  {createdReservation.confirmationNumber || createdReservation.blockingNumber}
                </p>
              </div>
              <div>
                <span className="text-xs text-[#4C534B] uppercase font-semibold">Total Amount</span>
                <p className="font-mono-num text-xl font-bold text-[#745815]">{formatCurrency(createdReservation.totalAmount)}</p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-2.5">
                {createdReservation.status === 'Blocked' && (
                  <button
                    type="button"
                    onClick={() => {
                      setCheckoutHold(createdReservation);
                      setCreatedReservation(null);
                    }}
                    className="px-5 py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
                  >
                    <CreditCard className="w-4 h-4" />
                    Pay Now
                  </button>
                )}
                {createdReservation.status === 'Confirmed' && createdReservation.ticketNumber && (
                  <button
                    type="button"
                    onClick={() => setETicketTarget(createdReservation)}
                    className="px-5 py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
                  >
                    <Ticket className="w-4 h-4" />
                    View E-Ticket
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/my-bookings')}
                  className="px-5 py-2.5 min-h-[42px] rounded-full jetly-green-btn text-sm font-bold uppercase tracking-wider"
                >
                  Go to My Bookings
                </button>
              </div>
            </div>
          </div>
        )}

        {!searching && !searchResult && !checkoutHold && !createdReservation && (
          <div className="space-y-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Recommended Flight Corridors</p>
              <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Popular Direct and Connecting Routes</h2>
            </div>
            <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
              {[
                { from: 'New York', to: 'London', date: '2026-12-20', note: 'Direct flagship & date range available' },
                { from: 'Hanoi', to: 'Ho Chi Minh City', date: '2026-12-20', note: 'Connecting itinerary via Da Nang' },
                { from: 'Dubai', to: 'London', date: '2026-12-20', note: 'Evening long-haul international' },
                { from: 'Singapore', to: 'Tokyo', date: '2026-12-20', note: 'Morning Pacific departure' },
              ].map((corridor) => (
                <button
                  key={`${corridor.from}-${corridor.to}`}
                  type="button"
                  onClick={() => {
                    const o = cities.find((c) => c.cityName === corridor.from) || null;
                    const d = cities.find((c) => c.cityName === corridor.to) || null;
                    setOriginQuery(corridor.from);
                    setDestQuery(corridor.to);
                    setOriginCity(o);
                    setDestCity(d);
                    setOriginResolution(null);
                    setDestResolution(null);
                    setDepartureDate(corridor.date);
                    setUseDateRange(false);
                  }}
                  className="jetly-card rounded-2xl p-5 text-left hover:border-[#745815] transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#745815] font-mono-num">
                      {corridor.date}
                    </span>
                    <Plane className="w-4 h-4 text-[#0E2D1F]" />
                  </div>
                  <div className="font-display text-lg font-bold text-[#0E2D1F]">
                    {corridor.from} → {corridor.to}
                  </div>
                  <p className="text-sm text-[#4C534B]">{corridor.note}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {!searching && searchResult && (
          <div className="space-y-6">
            {renderItineraryCards(
              'Onward Available Flights',
              searchResult.onwardOptions,
              searchResult.hasDirectOnward,
              selectedOnward,
              setSelectedOnward
            )}

            {tripType === 'RoundTrip' &&
              renderItineraryCards(
                'Return Available Flights',
                searchResult.returnOptions,
                searchResult.hasDirectReturn,
                selectedReturn,
                setSelectedReturn
              )}

            {quote && (
              <div ref={summaryRef} className="jetly-card rounded-2xl p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8D8] pb-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Fare and Policy Summary</p>
                    <h3 className="font-display text-2xl font-bold text-[#0E2D1F]">Complete Your Reservation</h3>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold text-[#0E2D1F] bg-[#EFE9DA] px-4 py-2 rounded-full font-mono-num">
                    <Sparkles className="w-4 h-4 text-[#745815]" />
                    Earn +{quote.estimatedSkyMiles} SkyMiles after payment succeeds
                  </div>
                </div>

                <div className="grid lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-4">
                    <div>
                      <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">
                        <Tag className="w-4 h-4 inline mr-1.5 text-[#745815]" />
                        Apply Active Promotion (Optional)
                      </label>
                      <select
                        value={selectedPromotionId ?? ''}
                        onChange={(e) => setSelectedPromotionId(e.target.value ? Number(e.target.value) : null)}
                        className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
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

                  <div className="lg:col-span-5 rounded-2xl bg-[#FAF7F0] border border-[#E4DCC6] p-5 space-y-4">
                    <div className="space-y-2.5 text-[15px]">
                      <div className="flex justify-between text-[#4C534B]">
                        <span>Passengers</span>
                        <span className="font-mono-num font-semibold text-[#0E2D1F]">{quote.totalPassengers}</span>
                      </div>
                      <div className="flex justify-between text-[#4C534B]">
                        <span>Subtotal</span>
                        <span className="font-mono-num">{formatCurrency(quote.subtotal)}</span>
                      </div>
                      {quote.discountAmount > 0 && (
                        <div className="flex justify-between text-emerald-800 font-medium">
                          <span>Promotion Discount ({quote.discountPercent}%)</span>
                          <span className="font-mono-num">-{formatCurrency(quote.discountAmount)}</span>
                        </div>
                      )}
                      <div className="flex justify-between text-[#4C534B]">
                        <span>Taxes and Airport Fees ({quote.taxRatePercent}%)</span>
                        <span className="font-mono-num">{formatCurrency(quote.taxAmount)}</span>
                      </div>
                      <div className="flex justify-between text-xl font-bold text-[#0E2D1F] pt-3 border-t border-[#E4DCC6]">
                        <span>Total Price (USD)</span>
                        <span className="font-mono-num text-[#745815]">{formatCurrency(quote.totalAmount)}</span>
                      </div>
                    </div>

                    {!isAuthenticated || !isCustomer ? (
                      <div className="rounded-xl bg-amber-50 border border-amber-300 p-4 space-y-3">
                        <p className="text-sm font-semibold text-amber-950">
                          Guests can only check availability. Please sign in or register a customer account to hold or purchase tickets.
                        </p>
                        <Link
                          to="/login"
                          state={{ from: '/booking' }}
                          onClick={persistCurrentDraft}
                          className="w-full py-3 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
                        >
                          <Plane className="w-4 h-4" />
                          Sign In / Register to Book
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {quote.blockRestrictionReason && (
                          <div className="rounded-xl bg-amber-50 border border-amber-300 p-3.5 text-sm text-amber-950">
                            {quote.blockRestrictionReason}
                          </div>
                        )}

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={!quote.canBlock || bookingBusy}
                            onClick={() => handleCreateHold(false)}
                            className="py-3 min-h-[44px] rounded-full border-2 border-[#745815] text-[#745815] text-sm font-bold uppercase tracking-wider hover:bg-[#FAF0D7] disabled:opacity-45 disabled:cursor-not-allowed transition-colors"
                          >
                            Block Free Hold
                          </button>
                          <button
                            type="button"
                            disabled={bookingBusy}
                            onClick={() => handleCreateHold(true)}
                            className="py-3 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider"
                          >
                            {bookingBusy ? 'Holding Seats...' : 'Proceed to Payment'}
                          </button>
                        </div>

                        {quote.canBlock && quote.confirmByDate && (
                          <p className="text-xs text-[#4C534B] text-center">
                            Free hold reserves seats until{' '}
                            <strong className="font-mono-num">{formatDateOnly(quote.confirmByDate)}</strong>. Tickets issue after payment succeeds.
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

      <ETicketModal reservation={eTicketTarget} onClose={() => setETicketTarget(null)} />
    </div>
  );
};
