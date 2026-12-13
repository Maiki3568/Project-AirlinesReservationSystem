import React, { useEffect, useState } from 'react';
import { Activity, DollarSign, Plane, Play, Users } from 'lucide-react';
import { AdminSidebar } from '../../components/AdminSidebar';
import { StatusBadge } from '../../components/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/adminApi';
import { AdminDashboard, LifecycleJobResult } from '../../types';
import { formatCurrency, formatDateOnly, formatDateTime } from '../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [jobResult, setJobResult] = useState<LifecycleJobResult | null>(null);
  const [runningJob, setRunningJob] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    adminApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError((err as Error).message));
  };

  useEffect(() => {
    load();
  }, []);

  const handleRunJob = async () => {
    setRunningJob(true);
    setError(null);
    try {
      const res = await adminApi.runLifecycleJob();
      setJobResult(res);
      load();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setRunningJob(false);
    }
  };

  const maxPax = data?.passengerVolumeByRoute.reduce((m, r) => Math.max(m, r.passengerCount), 1) || 1;

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Jetly Operations Overview</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123524]">
              Admin Flight Statistics - Overview
            </h1>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={runningJob}
              onClick={handleRunJob}
              className="px-5 py-2.5 rounded-full jetly-gold-btn text-xs font-bold uppercase tracking-wider inline-flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5" />
              {runningJob ? 'Running Job...' : 'Run 3-Week Reminder & Expiry Job'}
            </button>
          )}
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">

        {jobResult && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-xs font-semibold text-emerald-900">
            Lifecycle Job Executed: {jobResult.remindersSent} reminder(s) sent, {jobResult.autoCancelled} expired hold(s)
            auto-cancelled at {formatDateTime(jobResult.executedAtUtc)}.
          </div>
        )}
        {error && (
          <div className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-3 text-xs font-semibold text-rose-800">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6">
            {data && (
              <>
                <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <div className="jetly-card rounded-2xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#646159]">
                      <span>Total Flights Scheduled</span>
                      <Plane className="w-4 h-4 text-[#9c7e32]" />
                    </div>
                    <div className="text-3xl font-bold text-[#123524]">{data.totalScheduledFlights}</div>
                    <div className="text-xs text-[#9c7e32] font-semibold">Today: {data.totalFlightsToday}</div>
                  </div>

                  <div className="jetly-card rounded-2xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#646159]">
                      <span>Active Bookings</span>
                      <Users className="w-4 h-4 text-[#123524]" />
                    </div>
                    <div className="text-3xl font-bold text-[#123524]">{data.activeBookingsCount}</div>
                    <div className="text-xs text-[#595d56]">
                      {data.confirmedBookingsCount} Confirmed &bull; {data.blockedBookingsCount} On Hold
                    </div>
                  </div>

                  <div className="jetly-card rounded-2xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#646159]">
                      <span>Total Net Revenue</span>
                      <DollarSign className="w-4 h-4 text-[#9c7e32]" />
                    </div>
                    <div className="text-2xl font-bold text-[#123524]">{formatCurrency(data.totalRevenue)}</div>
                    <div className="text-xs text-emerald-700 font-semibold">
                      24h: {formatCurrency(data.revenueLast24Hours)}
                    </div>
                  </div>

                  <div className="jetly-card rounded-2xl p-5 space-y-1">
                    <div className="flex items-center justify-between text-xs text-[#646159]">
                      <span>On-Time Performance</span>
                      <Activity className="w-4 h-4 text-[#123524]" />
                    </div>
                    <div className="text-3xl font-bold text-[#123524]">{data.onTimePercentage}%</div>
                    <div className="text-xs text-[#595d56]">
                      Seat Utilization: <strong>{data.seatUtilizationPercentage}%</strong>
                    </div>
                  </div>
                </div>

                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#123524]">Passenger Volume by Route</h2>
                  {data.passengerVolumeByRoute.length === 0 ? (
                    <p className="text-sm text-[#646159]">No active passenger volume recorded yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {data.passengerVolumeByRoute.map((rv) => (
                        <div key={rv.routeLabel} className="space-y-1">
                          <div className="flex justify-between text-xs font-semibold">
                            <span className="text-[#123524]">{rv.routeLabel}</span>
                            <span className="text-[#9c7e32]">
                              {rv.passengerCount} pax ({formatCurrency(rv.revenue)})
                            </span>
                          </div>
                          <div className="h-3 rounded-full bg-[#f0eadc] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-[#8f7329] via-[#b49642] to-[#d6b863]"
                              style={{ width: `${Math.max(8, (rv.passengerCount / maxPax) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-display text-xl font-bold text-[#123524]">Upcoming Schedule Status</h2>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#ece5d5] text-[#6d6a61] uppercase">
                          <th className="py-2 pr-3">Flight</th>
                          <th className="py-2 pr-3">Route</th>
                          <th className="py-2 pr-3">Flight Date</th>
                          <th className="py-2 pr-3">Status</th>
                          <th className="py-2 text-right">Seats Available</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#f2ecdf]">
                        {data.recentSchedules.map((s) => (
                          <tr key={s.scheduleId}>
                            <td className="py-2.5 pr-3 font-bold text-[#123524]">{s.flightNumber}</td>
                            <td className="py-2.5 pr-3">{s.routeLabel}</td>
                            <td className="py-2.5 pr-3">{formatDateOnly(s.flightDate)}</td>
                            <td className="py-2.5 pr-3">
                              <StatusBadge status={s.status} />
                            </td>
                            <td className="py-2.5 text-right font-semibold">{s.totalAvailableSeats}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
