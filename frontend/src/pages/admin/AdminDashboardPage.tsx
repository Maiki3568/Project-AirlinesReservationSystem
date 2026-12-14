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
            <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Jetly Operations Overview</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#103222]">
              Operational Analytics &amp; Dispatch Overview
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
                    <div className="jetly-card rounded-2xl p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#5C5B52]">
                        <span>Total Flights Scheduled</span>
                        <Plane className="w-4 h-4 text-[#9A7B2C]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#103222]">{data.totalScheduledFlights}</div>
                      <div className="font-mono-num text-xs text-[#9A7B2C] font-semibold">Today: {data.totalFlightsToday}</div>
                    </div>

                    <div className="jetly-card rounded-2xl p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#5C5B52]">
                        <span>Active Bookings</span>
                        <Users className="w-4 h-4 text-[#103222]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#103222]">{data.activeBookingsCount}</div>
                      <div className="font-mono-num text-xs text-[#595D56]">
                        {data.confirmedBookingsCount} Confirmed &bull; {data.blockedBookingsCount} On Hold
                      </div>
                    </div>

                    <div className="jetly-card rounded-2xl p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#5C5B52]">
                        <span>Total Net Revenue</span>
                        <DollarSign className="w-4 h-4 text-[#9A7B2C]" />
                      </div>
                      <div className="font-mono-num text-2xl font-bold text-[#103222]">{formatCurrency(data.totalRevenue)}</div>
                      <div className="font-mono-num text-xs text-emerald-800 font-semibold">
                        24h: {formatCurrency(data.revenueLast24Hours)}
                      </div>
                    </div>

                    <div className="jetly-card rounded-2xl p-5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs text-[#5C5B52]">
                        <span>On-Time Performance</span>
                        <Activity className="w-4 h-4 text-[#103222]" />
                      </div>
                      <div className="font-mono-num text-3xl font-bold text-[#103222]">{data.onTimePercentage}%</div>
                      <div className="font-mono-num text-xs text-[#595D56]">
                        Seat Utilization: <strong>{data.seatUtilizationPercentage}%</strong>
                      </div>
                    </div>
                  </div>

                  <div className="grid lg:grid-cols-12 gap-5">
                    <div className="lg:col-span-8 jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="font-display text-xl font-bold text-[#103222]">Passenger Volume by Route</h2>
                        <span className="text-xs text-[#5C5B52]">Booked passengers &amp; net route revenue</span>
                      </div>
                      {data.passengerVolumeByRoute.length === 0 ? (
                        <p className="text-sm text-[#5C5B52] py-8 text-center">No active passenger volume recorded yet.</p>
                      ) : (
                        <div className="w-full h-72">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={data.passengerVolumeByRoute}
                              margin={{ top: 10, right: 16, left: -10, bottom: 16 }}
                            >
                              <CartesianGrid strokeDasharray="3 3" stroke="#E6DEC8" vertical={false} />
                              <XAxis
                                dataKey="routeLabel"
                                tick={{ fill: '#3C463E', fontSize: 11 }}
                                interval={0}
                                tickMargin={8}
                              />
                              <YAxis tick={{ fill: '#5C5B52', fontSize: 11 }} allowDecimals={false} />
                              <RechartsTooltip
                                contentStyle={{
                                  backgroundColor: '#FAF7F0',
                                  borderColor: '#E6DEC8',
                                  borderRadius: '12px',
                                  fontSize: '12px',
                                }}
                                formatter={(value, _name, item) => [
                                  `${value ?? 0} pax (${formatCurrency(item?.payload?.revenue ?? 0)})`,
                                  'Volume',
                                ]}
                              />
                              <Bar dataKey="passengerCount" fill="#9A7B2C" radius={[6, 6, 0, 0]} maxBarSize={54} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      )}
                    </div>

                    <div className="lg:col-span-4 jetly-card rounded-2xl p-5 sm:p-6 flex flex-col justify-between space-y-4">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#103222]">Fleet Reliability</h2>
                        <p className="text-xs text-[#5C5B52]">On-time dispatch ratio &amp; cabin load factor</p>
                      </div>

                      <div className="w-full h-44 flex items-center justify-center relative">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={onTimePieData}
                              innerRadius={52}
                              outerRadius={72}
                              dataKey="value"
                              startAngle={90}
                              endAngle={-270}
                              stroke="none"
                            >
                              <Cell fill="#103222" />
                              <Cell fill="#E6DEC8" />
                            </Pie>
                            <RechartsTooltip
                              contentStyle={{
                                backgroundColor: '#FAF7F0',
                                borderColor: '#E6DEC8',
                                borderRadius: '10px',
                                fontSize: '12px',
                              }}
                              formatter={(value) => `${value ?? 0}%`}
                            />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                          <span className="font-mono-num text-2xl font-bold text-[#103222]">
                            {data.onTimePercentage}%
                          </span>
                          <span className="text-[10px] uppercase tracking-wider text-[#5C5B52]">On Time</span>
                        </div>
                      </div>

                      <div className="space-y-1.5 pt-2 border-t border-[#EFE8D8]">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-[#3C463E]">Seat Utilization</span>
                          <span className="font-mono-num text-[#9A7B2C]">{data.seatUtilizationPercentage}%</span>
                        </div>
                        <div className="h-2.5 rounded-full bg-[#EFE8D8] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#9A7B2C]"
                            style={{ width: `${Math.min(100, Math.max(4, data.seatUtilizationPercentage))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
                    <h2 className="font-display text-xl font-bold text-[#103222]">Upcoming Schedule Status</h2>
                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs min-w-[540px]">
                        <thead>
                          <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                            <th className="py-2.5 pr-3">Flight</th>
                            <th className="py-2.5 pr-3">Route</th>
                            <th className="py-2.5 pr-3">Flight Date</th>
                            <th className="py-2.5 pr-3">Status</th>
                            <th className="py-2.5 text-right">Seats Available</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0EAD9]">
                          {data.recentSchedules.map((s) => (
                            <tr key={s.scheduleId}>
                              <td className="py-2.5 pr-3 font-mono-num font-bold text-[#103222]">{s.flightNumber}</td>
                              <td className="py-2.5 pr-3">{s.routeLabel}</td>
                              <td className="py-2.5 pr-3 font-mono-num">{formatDateOnly(s.flightDate)}</td>
                              <td className="py-2.5 pr-3">
                                <StatusBadge status={s.status} />
                              </td>
                              <td className="py-2.5 text-right font-mono-num font-semibold">{s.totalAvailableSeats}</td>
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
