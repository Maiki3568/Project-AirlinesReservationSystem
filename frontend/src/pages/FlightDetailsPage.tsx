import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Clock, Plane, Search } from 'lucide-react';
import { DelayAlertBanner } from '../components/DelayAlertBanner';
import { StatusBadge } from '../components/StatusBadge';
import { Skeleton } from '../components/ui/skeleton';
import { ApiError } from '../services/api';
import { flightApi } from '../services/flightApi';
import { FlightLookup } from '../types';
import { formatCurrency, formatDateOnly, formatDateTime, formatDuration } from '../utils/formatters';

export const FlightDetailsPage: React.FC = () => {
  const { scheduleId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [flightNumber, setFlightNumber] = useState(() => searchParams.get('flightNumber') || 'JT-101');
  const [flightDate, setFlightDate] = useState(() => {
    const qd = searchParams.get('flightDate');
    if (qd) return qd;
    const d = new Date();
    d.setDate(d.getDate() + 10);
    return d.toISOString().split('T')[0];
  });

  const [detail, setDetail] = useState<FlightLookup | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const runLookup = async (fn: string, fd: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await flightApi.lookupFlight(fn, fd);
      setDetail(res);
    } catch (err) {
      setDetail(null);
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (scheduleId) {
      const numericId = Number(scheduleId);
      if (!Number.isInteger(numericId) || numericId <= 0) {
        navigate('/404', {
          replace: true,
          state: {
            title: 'Flight Schedule Not Found',
            message: `The requested schedule identifier "${scheduleId}" is invalid.`,
          },
        });
        return;
      }

      setLoading(true);
      setError(null);
      flightApi
        .getScheduleDetail(numericId)
        .then(setDetail)
        .catch((err) => {
          if (err instanceof ApiError && err.status === 404) {
            navigate('/404', {
              replace: true,
              state: {
                title: 'Flight Schedule Not Found',
                message: err.message,
              },
            });
            return;
          }
          setError((err as Error).message);
        })
        .finally(() => setLoading(false));
    } else if (searchParams.get('flightNumber') && searchParams.get('flightDate')) {
      runLookup(searchParams.get('flightNumber')!, searchParams.get('flightDate')!);
    }
  }, [scheduleId, navigate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flightNumber.trim() || !flightDate) {
      setError('Please enter both flight number and flight date.');
      return;
    }
    runLookup(flightNumber.trim(), flightDate);
  };

  const hasDelayAlert = Boolean(detail && (detail.hasLastMinuteChange || detail.status === 'Delayed'));

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Public Flight Lookup</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#103222]">
              Flight Details{detail ? `: ${detail.flightNumber}` : ''}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="jetly-card rounded-2xl p-4 sm:p-5 grid sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-5">
              <label className="block text-xs font-semibold text-[#3C463E] mb-1">Flight Number</label>
              <input
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                placeholder="e.g. JT-101"
                className="font-mono-num w-full px-4 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-xs font-semibold text-[#3C463E] mb-1">Flight Date</label>
              <input
                type="date"
                value={flightDate}
                onChange={(e) => setFlightDate(e.target.value)}
                className="font-mono-num w-full px-4 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
              >
                <Search className="w-4 h-4" />
                {loading ? 'Searching...' : 'Query Flight'}
              </button>
            </div>
          </form>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {error && (
          <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 text-sm text-rose-900 flex flex-wrap items-center justify-between gap-3">
            <span>{error}</span>
            <Link to="/booking" className="text-xs font-bold text-[#103222] underline">
              Search Available Flights
            </Link>
          </div>
        )}

        {loading && (
          <div className="jetly-card rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <Skeleton className="h-8 w-44 bg-[#E6DEC8]/60" />
              <Skeleton className="h-8 w-28 rounded-full bg-[#E6DEC8]/60" />
            </div>
            <div className="grid md:grid-cols-3 gap-5">
              <Skeleton className="h-24 rounded-xl bg-[#E6DEC8]/50" />
              <Skeleton className="h-24 rounded-xl bg-[#E6DEC8]/50" />
              <Skeleton className="h-24 rounded-xl bg-[#E6DEC8]/50" />
            </div>
          </div>
        )}

        {!loading && detail && (
          <div className="space-y-5">
            {hasDelayAlert && (
              <DelayAlertBanner
                flightNumber={detail.flightNumber}
                routeLabel={`${detail.originCity} -> ${detail.destinationCity}`}
                notice={`Last-minute operational schedule change detected (${detail.status}). Please verify the revised local departure and arrival times below before boarding.`}
                scheduledDeparture={formatDateTime(detail.originLocalDeparture)}
                updatedDeparture={detail.originLocalCurrentDeparture ? formatDateTime(detail.originLocalCurrentDeparture) : null}
                scheduledArrival={formatDateTime(detail.destinationLocalArrival)}
                updatedArrival={detail.destinationLocalCurrentArrival ? formatDateTime(detail.destinationLocalCurrentArrival) : null}
              />
            )}

            <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE8D8] pb-4">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-[#103222] text-[#D8B85E] flex items-center justify-center">
                    <Plane className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className="font-mono-num font-display text-2xl font-bold text-[#103222]">{detail.flightNumber}</h2>
                    <p className="text-xs text-[#5C5B52] font-mono-num">
                      Date: {formatDateOnly(detail.flightDate)} &bull; Distance: {detail.distanceMiles} miles
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={detail.status} />
                  <Link
                    to="/booking"
                    className="px-5 py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider"
                  >
                    Book This Route
                  </Link>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-5 items-center">
                <div className="space-y-1.5">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9A7B2C]">Origin</span>
                  <h3 className="font-display text-xl font-bold text-[#103222]">{detail.originCity}</h3>
                  <p className="text-sm text-[#3C443D]">
                    Scheduled:{' '}
                    <strong className={`font-mono-num ${detail.originLocalCurrentDeparture ? 'line-through text-[#8D897E]' : 'text-[#103222]'}`}>
                      {formatDateTime(detail.originLocalDeparture)}
                    </strong>
                  </p>
                  {detail.originLocalCurrentDeparture && (
                    <p className="font-mono-num text-sm font-bold text-rose-900 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-lg inline-block">
                      Updated: {formatDateTime(detail.originLocalCurrentDeparture)}
                    </p>
                  )}
                  <p className="text-[11px] text-[#757268] font-mono-num">{detail.originTimeZone}</p>
                </div>

                <div className="text-center space-y-2 py-3 border-y md:border-y-0 md:border-x border-[#EFE8D8]">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#103222] bg-[#F0EAD9] px-3 py-1.5 rounded-full font-mono-num">
                    <Clock className="w-3.5 h-3.5 text-[#9A7B2C]" />
                    Duration: {formatDuration(detail.durationMinutes)}
                  </div>
                  <div className="text-xs text-[#5C5B52]">Non-stop Operational Service</div>
                </div>

                <div className="space-y-1.5 md:text-right">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#9A7B2C]">Destination</span>
                  <h3 className="font-display text-xl font-bold text-[#103222]">{detail.destinationCity}</h3>
                  <p className="text-sm text-[#3C443D]">
                    Scheduled:{' '}
                    <strong className={`font-mono-num ${detail.destinationLocalCurrentArrival ? 'line-through text-[#8D897E]' : 'text-[#103222]'}`}>
                      {formatDateTime(detail.destinationLocalArrival)}
                    </strong>
                  </p>
                  {detail.destinationLocalCurrentArrival && (
                    <p className="font-mono-num text-sm font-bold text-rose-900 bg-amber-100 border border-amber-300 px-2.5 py-1 rounded-lg inline-block">
                      Updated: {formatDateTime(detail.destinationLocalCurrentArrival)}
                    </p>
                  )}
                  <p className="text-[11px] text-[#757268] font-mono-num">{detail.destinationTimeZone}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EFE8D8]">
                <h4 className="font-display text-lg font-bold text-[#103222] mb-3">Seat Inventory &amp; Base Fares</h4>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
                  {detail.seatTiers.map((t) => (
                    <div key={t.inventoryId} className="rounded-xl border border-[#E6DEC8] bg-[#FAF7F0]/90 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs text-[#103222]">{t.cabinClassName}</span>
                        <span className="font-mono-num text-xs font-semibold text-[#9A7B2C]">{formatCurrency(t.baseFare)}</span>
                      </div>
                      <div className="text-[11px] text-[#5C5B52] mt-1 font-mono-num">
                        {t.smokingOptionName} &bull; {t.availableSeats} / {t.totalSeats} left
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
