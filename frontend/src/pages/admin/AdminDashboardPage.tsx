/**
 * Administrator and Clerk operational analytics dashboard showing KPIs, Recharts route volume,
 * fleet reliability, upcoming schedules, and manual lifecycle job trigger controls.
 */
import React, { useEffect, useState } from 'react';
import { Activity, DollarSign, Plane, Play, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { AdminSidebar } from '../../components/AdminSidebar';
import { StatusBadge } from '../../components/StatusBadge';
import { Skeleton } from '../../components/ui/skeleton';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/adminApi';
import { AdminDashboard, LifecycleJobResult } from '../../types';
import { formatCurrency, formatDateOnly, formatDateTime } from '../../utils/formatters';

export const AdminDashboardPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const [data, setData] = useState<AdminDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [jobResult, setJobResult] = useState<LifecycleJobResult | null>(null);
  const [runningJob, setRunningJob] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = () => {
    setLoading(true);
    adminApi
      .getDashboard()
      .then(setData)
      .catch((err) => setError((err as Error).message))
      .finally(() => setLoading(false));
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
      toast.success(
        `Lifecycle job finished: ${res.remindersSent} reminder(s), ${res.autoCancelled} expired hold(s) cancelled.`
      );
      load();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    } finally {
      setRunningJob(false);
    }
  };

  const onTimePieData = data
    ? [
        { name: 'On Time', value: Math.max(0, Math.min(100, data.onTimePercentage)) },
        { name: 'Delayed / Other', value: Math.max(0, 100 - Math.min(100, data.onTimePercentage)) },
      ]
    : [];

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Jetly Operations Overview</p>
            <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">
              Operational Analytics and Dispatch Overview
            </h1>
          </div>
          {isAdmin && (
            <button
              type="button"
              disabled={runningJob}
              onClick={handleRunJob}
              className="px-6 py-3 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center gap-2"
            >
              <Play className="w-4 h-4" />
              {runningJob ? 'Running Job...' : 'Run 3-Week Reminder and Expiry Job'}
            </button>
          )}
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {jobResult && (
          <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-3 text-xs font-semibold text-emerald-900">
            Lifecycle Job Executed: <span className="font-mono-num">{jobResult.remindersSent}</span> reminder(s) sent,{' '}
            <span className="font-mono-num">{jobResult.autoCancelled}</span> expired hold(s) auto-cancelled at{' '}
            <span className="font-mono-num">{formatDateTime(jobResult.executedAtUtc)}</span>.
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-3 text-xs font-semibold text-rose-900">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6 min-w-0">
            {loading && !data ? (
              <div className="space-y-4">
                <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                  <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/60" />
                  <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/60" />
                  <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/60" />
                  <Skeleton className="h-28 rounded-2xl bg-[#E6DEC8]/60" />
                </div>
                <Skeleton className="h-72 rounded-2xl bg-[#E6DEC8]/50" />
              </div>
            ) : (
              data && (
                <>
                  <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="jetly-card rounded-2xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-sm font-medium text-[#4C534B]">
                        <span>Total Flights Scheduled</span>
                        <Plane className="w-5 h-5 text-[#745815]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#0E2D1F]">{data.totalScheduledFlights}</div>
                      <div className="font-mono-num text-sm text-[#745815] font-semibold">Today: {data.totalFlightsToday}</div>
                    </div>

                    <div className="jetly-card rounded-2xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-sm font-medium text-[#4C534B]">
                        <span>Active Bookings</span>
                        <Users className="w-5 h-5 text-[#0E2D1F]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#0E2D1F]">{data.activeBookingsCount}</div>
                      <div className="font-mono-num text-sm text-[#4C534B]">
                        {data.confirmedBookingsCount} Confirmed &bull; {data.blockedBookingsCount} On Hold
                      </div>
                    </div>

                    <div className="jetly-card rounded-2xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-sm font-medium text-[#4C534B]">
                        <span>Total Net Revenue</span>
                        <DollarSign className="w-5 h-5 text-[#745815]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#0E2D1F]">{formatCurrency(data.totalRevenue)}</div>
                      <div className="font-mono-num text-sm text-emerald-800 font-semibold">
                        24h: {formatCurrency(data.revenueLast24Hours)}
                      </div>
                    </div>

                    <div className="jetly-card rounded-2xl p-5 space-y-2">
                      <div className="flex items-center justify-between text-sm font-medium text-[#4C534B]">
                        <span>On-Time Performance</span>
                        <Activity className="w-5 h-5 text-[#0E2D1F]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#0E2D1F]">{data.onTimePercentage}%</div>
                      <div className="font-mono-num text-sm text-[#4C534B]">
                        Seat Utilization: <strong>{data.seatUtilizationPercentage}%</strong>
                      </div>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-8 jetly-card rounded-2xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Passenger Volume by Route</h2>
                        <span className="text-sm text-[#4C534B]">Booked passengers and net route revenue</span>
                      </div>
                      {data.passengerVolumeByRoute.length === 0 ? (
                        <p className="text-base text-[#4C534B] py-8 text-center">No active passenger volume recorded yet.</p>
                      ) : (
                        <div className="w-full h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={data.passengerVolumeByRoute}
                              margin={{ top: 10, right: 16, left: -10, bottom: 16 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#E4DCC6" vertical={false} />
                              <XAxis
                                dataKey="routeLabel"
                                tick={{ fill: '#183024', fontSize: 12 }}
                                interval={0}
                                tickMargin={8}
                              />
                              <YAxis tick={{ fill: '#4C534B', fontSize: 12 }} allowDecimals={false} />
                              <RechartsTooltip
                                contentStyle={{
                                  backgroundColor: '#FAF7F0',
                                  borderColor: '#E4DCC6',
                                  borderRadius: '12px',
                                  fontSize: '13px',
                                }}
                                formatter={(value, _name, item) => [
                                  `${value ?? 0} pax (${formatCurrency(item?.payload?.revenue ?? 0)})`,
                                  'Volume',
                                ]}
                              />
                              <Bar dataKey="passengerCount" fill="#745815" radius={[8, 8, 0, 0]} maxBarSize={56} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-4 jetly-card rounded-2xl p-6 flex flex-col justify-between space-y-4">
                      <div>
                        <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Fleet Reliability</h2>
                        <p className="text-sm text-[#4C534B]">On-time dispatch ratio and cabin load factor</p>
                      </div>

                      <div className="w-full h-44 flex items-center justify-center relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={onTimePieData}
                              innerRadius={54}
                              outerRadius={74}
                              dataKey="value"
                              startAngle={90}
                              endAngle={-270}
                              stroke="none"
                            >
                              <Cell fill="#0E2D1F" />
                              <Cell fill="#E4DCC6" />
                            </Pie>
                            <RechartsTooltip
                              contentStyle={{
                                backgroundColor: '#FAF7F0',
                                borderColor: '#E4DCC6',
                                borderRadius: '10px',
                                fontSize: '13px',
                              }}
                              formatter={(value) => `${value ?? 0}%`}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="font-mono-num text-2xl font-bold text-[#0E2D1F]">
                            {data.onTimePercentage}%
                          </span>
                          <span className="text-xs uppercase tracking-wider text-[#4C534B]">On Time</span>
                        </div>
                      </div>

                      <div className="space-y-2 pt-2 border-t border-[#EFE8D8]">
                        <div className="flex justify-between text-sm font-semibold">
                          <span className="text-[#2E3830]">Seat Utilization</span>
                          <span className="font-mono-num text-[#745815]">{data.seatUtilizationPercentage}%</span>
                        </div>
                        <div className="h-3 rounded-full bg-[#EFE9DA] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#745815] transition-all duration-300"
                            style={{ width: `${Math.min(100, Math.max(0, data.seatUtilizationPercentage))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="jetly-card rounded-2xl p-6 space-y-4">
                    <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Upcoming Schedule Status</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-sm min-w-[540px]">
                        <thead>
                          <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                            <th className="py-3 pr-3">Flight</th>
                            <th className="py-3 pr-3">Route</th>
                            <th className="py-3 pr-3">Flight Date</th>
                            <th className="py-3 pr-3">Status</th>
                            <th className="py-3 text-right">Seats Available</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#EFE9DA]">
                          {data.recentSchedules.map((s) => (
                            <tr key={s.scheduleId}>
                              <td className="py-3 pr-3 font-mono-num font-bold text-[#0E2D1F]">{s.flightNumber}</td>
                              <td className="py-3 pr-3 text-[#183024]">{s.routeLabel.replace(/->/g, '→')}</td>
                              <td className="py-3 pr-3 font-mono-num">{formatDateOnly(s.flightDate)}</td>
                              <td className="py-3 pr-3">
                                <StatusBadge status={s.status} />
                              </td>
                              <td className="py-3 text-right font-mono-num font-semibold text-[#0E2D1F]">{s.totalAvailableSeats}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
