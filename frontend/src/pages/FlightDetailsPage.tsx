/**
 * Public flight schedule lookup page displaying local departure/arrival times, disruption alerts, and seat tiers.
 */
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
            <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Public Flight Lookup</p>
            <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">
              Flight Details{detail ? `: ${detail.flightNumber}` : ''}
            </h1>
          </div>

          <form onSubmit={handleSubmit} className="jetly-card rounded-2xl p-5 grid sm:grid-cols-12 gap-4 items-end">
            <div className="sm:col-span-5">
              <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight Number</label>
              <input
                type="text"
                value={flightNumber}
                onChange={(e) => setFlightNumber(e.target.value)}
                placeholder="e.g. JT-101"
                className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px] text-[#0E2D1F]"
                required
              />
            </div>
            <div className="sm:col-span-4">
              <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight Date</label>
              <input
                type="date"
                value={flightDate}
                onChange={(e) => setFlightDate(e.target.value)}
                className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px] text-[#0E2D1F]"
                required
              />
            </div>
            <div className="sm:col-span-3">
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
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

        {!loading && !detail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Active Dispatch Shortcuts</p>
                <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Featured Scheduled Flights</h2>
              </div>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              {[
                { fn: 'JT-101', route: 'New York → London', tag: 'Transatlantic Flagship', date: flightDate },
                { fn: 'JT-801', route: 'Hanoi → Da Nang', tag: 'Vietnam Trunk Corridor', date: '2026-12-20' },
                { fn: 'JT-203', route: 'Dubai → London', tag: 'Evening International', date: '2026-12-20' },
              ].map((item) => (
                <button
                  key={item.fn}
                  type="button"
                  onClick={() => {
                    setFlightNumber(item.fn);
                    setFlightDate(item.date);
                    runLookup(item.fn, item.date);
                  }}
                  className="jetly-card rounded-2xl p-5 text-left hover:border-[#745815] transition-colors space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-num text-lg font-bold text-[#0E2D1F]">{item.fn}</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#EFE9DA] text-[#745815] text-xs font-semibold">
                      {item.date}
                    </span>
                  </div>
                  <div className="font-display text-lg font-bold text-[#0E2D1F]">{item.route}</div>
                  <p className="text-sm text-[#4C534B]">{item.tag}</p>
                </button>
              ))}
            </div>
          </div>
        )}

        {!loading && detail && (
          <div className="space-y-5">
            {hasDelayAlert && (
              <DelayAlertBanner
                flightNumber={detail.flightNumber}
                routeLabel={`${detail.originCity} → ${detail.destinationCity}`}
                notice={`Last-minute operational schedule change detected (${detail.status}). Please verify the revised local departure and arrival times below before boarding.`}
                scheduledDeparture={formatDateTime(detail.originLocalDeparture)}
                updatedDeparture={detail.originLocalCurrentDeparture ? formatDateTime(detail.originLocalCurrentDeparture) : null}
                scheduledArrival={formatDateTime(detail.destinationLocalArrival)}
                updatedArrival={detail.destinationLocalCurrentArrival ? formatDateTime(detail.destinationLocalCurrentArrival) : null}
              />
            )}

            <div className="jetly-card rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#EFE8D8] pb-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-2xl bg-[#0E2D1F] text-[#E5C97B] flex items-center justify-center">
                    <Plane className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="font-mono-num font-display text-2xl sm:text-3xl font-bold text-[#0E2D1F]">{detail.flightNumber}</h2>
                    <p className="text-sm text-[#4C534B] font-mono-num">
                      Date: {formatDateOnly(detail.flightDate)} &bull; Distance: {detail.distanceMiles} miles
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={detail.status} />
                  <Link
                    to="/booking"
                    className="px-5 py-2.5 min-h-[42px] inline-flex items-center rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider"
                  >
                    Book This Route
                  </Link>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-5 items-center">
                <div className="space-y-1.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#745815]">Origin</span>
                  <h3 className="font-display text-2xl font-bold text-[#0E2D1F]">{detail.originCity}</h3>
                  <p className="text-[15px] text-[#2E3830]">
                    Scheduled:{' '}
                    <strong className={`font-mono-num ${detail.originLocalCurrentDeparture ? 'line-through text-[#6E6B62]' : 'text-[#0E2D1F]'}`}>
                      {formatDateTime(detail.originLocalDeparture)}
                    </strong>
                  </p>
                  {detail.originLocalCurrentDeparture && (
                    <p className="font-mono-num text-[15px] font-bold text-rose-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-lg inline-block">
                      Updated: {formatDateTime(detail.originLocalCurrentDeparture)}
                    </p>
                  )}
                  <p className="text-xs text-[#4C534B] font-mono-num">{detail.originTimeZone}</p>
                </div>

                <div className="text-center space-y-2 py-3 border-y md:border-y-0 md:border-x border-[#EFE8D8]">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-[#0E2D1F] bg-[#EFE9DA] px-4 py-2 rounded-full font-mono-num">
                    <Clock className="w-4 h-4 text-[#745815]" />
                    Duration: {formatDuration(detail.durationMinutes)}
                  </div>
                  <div className="text-sm text-[#4C534B]">Non-stop Operational Service</div>
                </div>

                <div className="space-y-1.5 md:text-right">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#745815]">Destination</span>
                  <h3 className="font-display text-2xl font-bold text-[#0E2D1F]">{detail.destinationCity}</h3>
                  <p className="text-[15px] text-[#2E3830]">
                    Scheduled:{' '}
                    <strong className={`font-mono-num ${detail.destinationLocalCurrentArrival ? 'line-through text-[#6E6B62]' : 'text-[#0E2D1F]'}`}>
                      {formatDateTime(detail.destinationLocalArrival)}
                    </strong>
                  </p>
                  {detail.destinationLocalCurrentArrival && (
                    <p className="font-mono-num text-[15px] font-bold text-rose-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-lg inline-block">
                      Updated: {formatDateTime(detail.destinationLocalCurrentArrival)}
                    </p>
                  )}
                  <p className="text-xs text-[#4C534B] font-mono-num">{detail.destinationTimeZone}</p>
                </div>
              </div>

              <div className="pt-4 border-t border-[#EFE8D8]">
                <h4 className="font-display text-xl font-bold text-[#0E2D1F] mb-3.5">Seat Inventory and Base Fares</h4>
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
                  {detail.seatTiers.map((t) => (
                    <div key={t.inventoryId} className="rounded-xl border border-[#E4DCC6] bg-[#FAF7F0]/90 p-4">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-sm text-[#0E2D1F]">{t.cabinClassName}</span>
                        <span className="font-mono-num text-sm font-bold text-[#745815]">{formatCurrency(t.baseFare)}</span>
                      </div>
                      <div className="text-xs text-[#4C534B] mt-1.5 font-mono-num">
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
