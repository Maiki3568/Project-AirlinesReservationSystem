/**
 * Staff operations console managing schedules, flights, routes, cities, seat inventory tiers,
 * last-minute schedule changes, and per-flight passenger manifests.
 */
import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Edit3, Plus, Search, Sliders, Trash2, Users } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSidebar } from '../../components/AdminSidebar';
import { StatusBadge } from '../../components/StatusBadge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Skeleton } from '../../components/ui/skeleton';
import { useAuth } from '../../context/AuthContext';
import { adminApi } from '../../services/adminApi';
import { flightApi } from '../../services/flightApi';
import {
  City,
  FlightAdmin,
  ReferenceData,
  RouteAdmin,
  ScheduleAdmin,
  SchedulePassengersResponse,
  SeatTier,
} from '../../types';
import { formatCurrency, formatDateOnly, formatDateTime } from '../../utils/formatters';

const SCHEDULES_PAGE_SIZE = 12;

export const AdminFlightManagementPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const [tab, setTab] = useState<'schedules' | 'flights' | 'routes' | 'cities'>('schedules');

  const [schedules, setSchedules] = useState<ScheduleAdmin[]>([]);
  const [schedulePage, setSchedulePage] = useState(1);
  const [flights, setFlights] = useState<FlightAdmin[]>([]);
  const [routes, setRoutes] = useState<RouteAdmin[]>([]);
  const [cities, setCities] = useState<City[]>([]);
  const [refData, setRefData] = useState<ReferenceData | null>(null);

  const [filterFlight, setFilterFlight] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [newSchedule, setNewSchedule] = useState({
    flightId: 0,
    flightDate: '',
    scheduledDeparture: '',
    scheduledArrival: '',
    defaultClubBaseFare: 450,
  });

  const [editingSchedule, setEditingSchedule] = useState<ScheduleAdmin | null>(null);
  const [editSchedForm, setEditSchedForm] = useState({
    scheduledDeparture: '',
    scheduledArrival: '',
    currentDeparture: '',
    currentArrival: '',
    status: 'Scheduled',
  });

  const [inventorySchedule, setInventorySchedule] = useState<ScheduleAdmin | null>(null);
  const [inventories, setInventories] = useState<SeatTier[]>([]);
  const [passengerModalSchedule, setPassengerModalSchedule] = useState<ScheduleAdmin | null>(null);
  const [passengerManifest, setPassengerManifest] = useState<SchedulePassengersResponse | null>(null);
  const [loadingPassengers, setLoadingPassengers] = useState(false);
  const [invForm, setInvForm] = useState({
    cabinClassId: 1,
    smokingOptionId: 2,
    totalSeats: 20,
    availableSeats: 20,
    baseFare: 500,
  });

  const [newFlight, setNewFlight] = useState({ routeId: 0, flightNumber: '', isOperational: true });
  const [newRoute, setNewRoute] = useState({ originCityId: 0, destinationCityId: 0, distanceMiles: 1000 });
  const [newCity, setNewCity] = useState({
    cityName: '',
    region: '',
    country: '',
    timeZone: 'UTC',
    latitude: 0,
    longitude: 0,
  });

  const loadAll = async () => {
    setLoading(true);
    try {
      const [scheds, fls, rts, cts, rd] = await Promise.all([
        adminApi.getSchedules({ flightNumber: filterFlight || undefined, status: filterStatus || undefined }),
        adminApi.getFlights(),
        adminApi.getRoutes(),
        adminApi.getCities(),
        flightApi.getReferenceData(),
      ]);
      setSchedules(scheds);
      setFlights(fls);
      setRoutes(rts);
      setCities(cts);
      setRefData(rd);
      if (fls.length > 0 && newSchedule.flightId === 0) {
        setNewSchedule((s) => ({ ...s, flightId: fls[0].flightId }));
      }
      if (rts.length > 0 && newFlight.routeId === 0) {
        setNewFlight((f) => ({ ...f, routeId: rts[0].routeId }));
      }
      if (cts.length >= 2 && newRoute.originCityId === 0) {
        setNewRoute((r) => ({ ...r, originCityId: cts[0].cityId, destinationCityId: cts[1].cityId }));
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setSchedulePage(1);
    loadAll();
  }, [filterFlight, filterStatus]);

  const toLocalInput = (iso?: string | null) => (iso ? iso.slice(0, 16) : '');

  const totalSchedulePages = Math.max(1, Math.ceil(schedules.length / SCHEDULES_PAGE_SIZE));
  const safePage = Math.min(schedulePage, totalSchedulePages);
  const paginatedSchedules = schedules.slice(
    (safePage - 1) * SCHEDULES_PAGE_SIZE,
    safePage * SCHEDULES_PAGE_SIZE
  );

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await adminApi.createSchedule({
        flightId: newSchedule.flightId,
        flightDate: newSchedule.flightDate,
        scheduledDeparture: newSchedule.scheduledDeparture,
        scheduledArrival: newSchedule.scheduledArrival,
        autoGenerateDefaultInventory: true,
        defaultClubBaseFare: newSchedule.defaultClubBaseFare,
      });
      const msg = 'Flight schedule created with default seat inventory.';
      setNotice(msg);
      toast.success(msg);
      await loadAll();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const openEditSchedule = (s: ScheduleAdmin) => {
    setEditingSchedule(s);
    setEditSchedForm({
      scheduledDeparture: toLocalInput(s.scheduledDeparture),
      scheduledArrival: toLocalInput(s.scheduledArrival),
      currentDeparture: toLocalInput(s.currentDeparture),
      currentArrival: toLocalInput(s.currentArrival),
      status: s.status,
    });
  };

  const handleUpdateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSchedule) return;
    setError(null);
    try {
      await adminApi.updateSchedule(editingSchedule.scheduleId, {
        scheduledDeparture: editSchedForm.scheduledDeparture,
        scheduledArrival: editSchedForm.scheduledArrival,
        currentDeparture: editSchedForm.currentDeparture || null,
        currentArrival: editSchedForm.currentArrival || null,
        status: editSchedForm.status,
      });
      setEditingSchedule(null);
      const msg = 'Flight schedule updated.';
      setNotice(msg);
      toast.success(msg);
      await loadAll();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const openInventoryModal = async (s: ScheduleAdmin) => {
    setInventorySchedule(s);
    try {
      const list = await adminApi.getScheduleInventory(s.scheduleId);
      setInventories(list);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const openPassengersModal = async (s: ScheduleAdmin) => {
    setPassengerModalSchedule(s);
    setPassengerManifest(null);
    setLoadingPassengers(true);
    setError(null);
    try {
      const data = await adminApi.getSchedulePassengers(s.scheduleId);
      setPassengerManifest(data);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
      setPassengerModalSchedule(null);
    } finally {
      setLoadingPassengers(false);
    }
  };

  const handleSaveInventory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inventorySchedule) return;
    setError(null);
    try {
      await adminApi.upsertScheduleInventory(inventorySchedule.scheduleId, invForm);
      const list = await adminApi.getScheduleInventory(inventorySchedule.scheduleId);
      setInventories(list);
      const msg = 'Seat inventory updated.';
      setNotice(msg);
      toast.success(msg);
      await loadAll();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Operations and Schedules</p>
          <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">Admin Flight Management</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-semibold text-rose-900">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6 min-w-0">
            <div className="flex flex-wrap gap-2">
              {(['schedules', 'flights', 'routes', 'cities'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTab(t)}
                  className={`px-5 py-2.5 min-h-[40px] rounded-full text-sm font-bold uppercase tracking-wider transition-colors ${
                    tab === t ? 'bg-[#0E2D1F] text-[#FAF7F0]' : 'bg-white border border-[#D8CEB4] text-[#2E3830] hover:bg-[#EFE9DA]'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {tab === 'schedules' && (
              <div className="space-y-6">
                {isAdmin && (
                  <form onSubmit={handleCreateSchedule} className="jetly-card rounded-2xl p-6 space-y-4">
                    <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Create New Flight Schedule</h2>
                    <div className="grid sm:grid-cols-2 xl:grid-cols-12 gap-4 items-end">
                      <div className="sm:col-span-2 xl:col-span-4">
                        <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight</label>
                        <select
                          value={newSchedule.flightId}
                          onChange={(e) => setNewSchedule({ ...newSchedule, flightId: Number(e.target.value) })}
                          className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                        >
                          {flights.map((f) => (
                            <option key={f.flightId} value={f.flightId}>
                              {f.flightNumber} ({f.originCityName} → {f.destinationCityName})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="xl:col-span-2">
                        <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight Date</label>
                        <input
                          type="date"
                          value={newSchedule.flightDate}
                          onChange={(e) => setNewSchedule({ ...newSchedule, flightDate: e.target.value })}
                          className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                          required
                        />
                      </div>
                      <div className="xl:col-span-3">
                        <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Departure (UTC)</label>
                        <input
                          type="datetime-local"
                          value={newSchedule.scheduledDeparture}
                          onChange={(e) => setNewSchedule({ ...newSchedule, scheduledDeparture: e.target.value })}
                          className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                          required
                        />
                      </div>
                      <div className="xl:col-span-3">
                        <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Arrival (UTC)</label>
                        <input
                          type="datetime-local"
                          value={newSchedule.scheduledArrival}
                          onChange={(e) => setNewSchedule({ ...newSchedule, scheduledArrival: e.target.value })}
                          className="font-mono-num w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                          required
                        />
                      </div>
                      <div className="sm:col-span-2 xl:col-span-12 flex justify-end">
                        <button
                          type="submit"
                          className="px-6 py-2.5 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold inline-flex items-center justify-center gap-2"
                        >
                          <Plus className="w-4 h-4" />
                          Add Schedule
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="jetly-card rounded-2xl p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Active Flight Schedules</h2>
                      <p className="font-mono-num text-xs sm:text-sm text-[#4C534B] mt-0.5">
                        {schedules.length} total schedule(s) &bull; Page {safePage} of {totalSchedulePages}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5">
                      <div className="relative">
                        <Search className="w-4 h-4 text-[#5C5B52] absolute left-3.5 top-3" />
                        <input
                          type="text"
                          value={filterFlight}
                          onChange={(e) => setFilterFlight(e.target.value)}
                          placeholder="Search Flight ID"
                          className="pl-10 pr-3.5 py-2 min-h-[40px] rounded-xl border border-[#D8CEB4] text-sm w-48 sm:w-56"
                        />
                      </div>
                      <select
                        value={filterStatus}
                        onChange={(e) => setFilterStatus(e.target.value)}
                        className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[#D8CEB4] text-sm bg-white"
                      >
                        <option value="">All Statuses</option>
                        <option value="Scheduled">Scheduled</option>
                        <option value="Delayed">Delayed</option>
                        <option value="Cancelled">Cancelled</option>
                        <option value="Departed">Departed</option>
                        <option value="Arrived">Arrived</option>
                      </select>
                    </div>
                  </div>

                  {loading ? (
                    <div className="space-y-2.5">
                      <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                      <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                      <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm min-w-[740px]">
                          <thead>
                            <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                              <th className="py-3 pr-3">Flight ID</th>
                              <th className="py-3 pr-3">Route</th>
                              <th className="py-3 pr-3">Date and UTC Departure</th>
                              <th className="py-3 pr-3">Status</th>
                              <th className="py-3 pr-3">Seats</th>
                              <th className="py-3 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#EFE9DA]">
                            {paginatedSchedules.map((s) => (
                              <tr key={s.scheduleId}>
                                <td className="py-3.5 pr-3 font-mono-num font-bold text-[#0E2D1F]">{s.flightNumber}</td>
                                <td className="py-3.5 pr-3 font-medium text-[#183024]">{s.routeLabel.replace(/->/g, '→')}</td>
                                <td className="py-3.5 pr-3">
                                  <div className="font-mono-num font-medium">{formatDateOnly(s.flightDate)}</div>
                                  <div className="font-mono-num text-xs text-[#4C534B]">{formatDateTime(s.scheduledDeparture)}</div>
                                  {s.currentDeparture && (
                                    <div className="font-mono-num text-xs font-bold text-amber-800">
                                      Updated: {formatDateTime(s.currentDeparture)}
                                    </div>
                                  )}
                                </td>
                                <td className="py-3.5 pr-3">
                                  <StatusBadge status={s.status} />
                                </td>
                                <td className="py-3.5 pr-3 font-mono-num font-semibold text-[#0E2D1F]">{s.totalAvailableSeats}</td>
                                <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                                  <button
                                    type="button"
                                    onClick={() => openPassengersModal(s)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full bg-[#0E2D1F] text-[#FAF7F0] hover:bg-[#16422E] text-xs sm:text-sm font-semibold"
                                  >
                                    <Users className="w-3.5 h-3.5" />
                                    Passengers
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => openInventoryModal(s)}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-[#0E2D1F] hover:bg-[#EFE9DA] text-xs sm:text-sm font-semibold"
                                  >
                                    <Sliders className="w-3.5 h-3.5" />
                                    Seats
                                  </button>
                                  {isAdmin && (
                                    <>
                                      <button
                                        type="button"
                                        onClick={() => openEditSchedule(s)}
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-[#745815] hover:bg-[#FAF0D7] text-xs sm:text-sm font-semibold"
                                      >
                                        <Edit3 className="w-3.5 h-3.5" />
                                        Edit
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          adminApi
                                            .deleteSchedule(s.scheduleId)
                                            .then(() => {
                                              toast.success(`Deleted schedule ${s.flightNumber}`);
                                              return loadAll();
                                            })
                                            .catch((err) => {
                                              const msg = (err as Error).message;
                                              setError(msg);
                                              toast.error(msg);
                                            })
                                        }
                                        className="inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-lg text-rose-700 hover:bg-rose-50 text-xs sm:text-sm font-semibold"
                                      >
                                        <Trash2 className="w-3.5 h-3.5" />
                                        Delete
                                      </button>
                                    </>
                                  )}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>

                      {totalSchedulePages > 1 && (
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#EFE8D8]">
                          <span className="font-mono-num text-xs text-[#5C5B52]">
                            Showing {(safePage - 1) * SCHEDULES_PAGE_SIZE + 1}–
                            {Math.min(safePage * SCHEDULES_PAGE_SIZE, schedules.length)} of {schedules.length}
                          </span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={safePage <= 1}
                              onClick={() => setSchedulePage((p) => Math.max(1, p - 1))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DED4BA] bg-white text-xs font-semibold text-[#103222] disabled:opacity-45 hover:bg-[#F0EAD9]"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                              Prev
                            </button>
                            <span className="font-mono-num text-xs font-semibold text-[#103222] px-2">
                              {safePage} / {totalSchedulePages}
                            </span>
                            <button
                              type="button"
                              disabled={safePage >= totalSchedulePages}
                              onClick={() => setSchedulePage((p) => Math.min(totalSchedulePages, p + 1))}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-[#DED4BA] bg-white text-xs font-semibold text-[#103222] disabled:opacity-45 hover:bg-[#F0EAD9]"
                            >
                              Next
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {tab === 'flights' && (
              <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-5">
                {isAdmin && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await adminApi.createFlight(newFlight);
                        setNewFlight({ ...newFlight, flightNumber: '' });
                        const msg = 'Flight created.';
                        setNotice(msg);
                        toast.success(msg);
                        await loadAll();
                      } catch (err) {
                        const msg = (err as Error).message;
                        setError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="grid sm:grid-cols-4 gap-3 items-end border-b border-[#EFE8D8] pb-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold mb-1">Route</label>
                      <select
                        value={newFlight.routeId}
                        onChange={(e) => setNewFlight({ ...newFlight, routeId: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm bg-white"
                      >
                        {routes.map((r) => (
                          <option key={r.routeId} value={r.routeId}>
                            {r.originCityName} &rarr; {r.destinationCityName}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Flight Number</label>
                      <input
                        type="text"
                        value={newFlight.flightNumber}
                        onChange={(e) => setNewFlight({ ...newFlight, flightNumber: e.target.value })}
                        placeholder="e.g. JT-888"
                        className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                        required
                      />
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold pb-2">
                      <input
                        type="checkbox"
                        checked={newFlight.isOperational}
                        onChange={(e) => setNewFlight({ ...newFlight, isOperational: e.target.checked })}
                      />
                      Operational
                    </label>
                    <button type="submit" className="py-2.5 rounded-full jetly-gold-btn text-xs font-bold">
                      Add Flight
                    </button>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[540px]">
                    <thead>
                      <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                        <th className="py-2">Flight Number</th>
                        <th className="py-2">Origin &rarr; Destination</th>
                        <th className="py-2">Distance</th>
                        <th className="py-2">Operational</th>
                        {isAdmin && <th className="py-2 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAD9]">
                      {flights.map((f) => (
                        <tr key={f.flightId}>
                          <td className="py-2.5 font-mono-num font-bold text-[#103222]">{f.flightNumber}</td>
                          <td className="py-2.5">
                            {f.originCityName} &rarr; {f.destinationCityName}
                          </td>
                          <td className="py-2.5 font-mono-num">{f.distanceMiles} mi</td>
                          <td className="py-2.5">{f.isOperational ? 'Yes' : 'No'}</td>
                          {isAdmin && (
                            <td className="py-2.5 text-right space-x-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .updateFlight(f.flightId, {
                                      routeId: f.routeId,
                                      flightNumber: f.flightNumber,
                                      isOperational: !f.isOperational,
                                    })
                                    .then(() => {
                                      toast.success(`Updated ${f.flightNumber}`);
                                      return loadAll();
                                    })
                                    .catch((err) => toast.error((err as Error).message))
                                }
                                className="text-[#9A7B2C] font-semibold hover:underline"
                              >
                                Toggle Operational
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .deleteFlight(f.flightId)
                                    .then(() => {
                                      toast.success(`Deleted ${f.flightNumber}`);
                                      return loadAll();
                                    })
                                    .catch((err) => toast.error((err as Error).message))
                                }
                                className="text-rose-700 font-semibold hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'routes' && (
              <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-5">
                {isAdmin && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await adminApi.createRoute(newRoute);
                        const msg = 'Route created.';
                        setNotice(msg);
                        toast.success(msg);
                        await loadAll();
                      } catch (err) {
                        const msg = (err as Error).message;
                        setError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="grid sm:grid-cols-4 gap-3 items-end border-b border-[#EFE8D8] pb-4"
                  >
                    <div>
                      <label className="block text-xs font-semibold mb-1">Origin City</label>
                      <select
                        value={newRoute.originCityId}
                        onChange={(e) => setNewRoute({ ...newRoute, originCityId: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm bg-white"
                      >
                        {cities.map((c) => (
                          <option key={c.cityId} value={c.cityId}>
                            {c.cityName} ({c.region})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Destination City</label>
                      <select
                        value={newRoute.destinationCityId}
                        onChange={(e) => setNewRoute({ ...newRoute, destinationCityId: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm bg-white"
                      >
                        {cities.map((c) => (
                          <option key={c.cityId} value={c.cityId}>
                            {c.cityName} ({c.region})
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Distance (Miles)</label>
                      <input
                        type="number"
                        min={1}
                        value={newRoute.distanceMiles}
                        onChange={(e) => setNewRoute({ ...newRoute, distanceMiles: Number(e.target.value) })}
                        className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                        required
                      />
                    </div>
                    <button type="submit" className="py-2.5 rounded-full jetly-gold-btn text-xs font-bold">
                      Add Route
                    </button>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[460px]">
                    <thead>
                      <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                        <th className="py-2">Origin</th>
                        <th className="py-2">Destination</th>
                        <th className="py-2">Distance (Miles)</th>
                        {isAdmin && <th className="py-2 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAD9]">
                      {routes.map((r) => (
                        <tr key={r.routeId}>
                          <td className="py-2.5 font-semibold text-[#103222]">{r.originCityName}</td>
                          <td className="py-2.5 font-semibold text-[#103222]">{r.destinationCityName}</td>
                          <td className="py-2.5 font-mono-num">{r.distanceMiles} mi</td>
                          {isAdmin && (
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .deleteRoute(r.routeId)
                                    .then(() => {
                                      toast.success('Route removed.');
                                      return loadAll();
                                    })
                                    .catch((err) => toast.error((err as Error).message))
                                }
                                className="text-rose-700 font-semibold hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {tab === 'cities' && (
              <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-5">
                {isAdmin && (
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      try {
                        await adminApi.createCity(newCity);
                        setNewCity({ cityName: '', region: '', country: '', timeZone: 'UTC', latitude: 0, longitude: 0 });
                        const msg = 'City created.';
                        setNotice(msg);
                        toast.success(msg);
                        await loadAll();
                      } catch (err) {
                        const msg = (err as Error).message;
                        setError(msg);
                        toast.error(msg);
                      }
                    }}
                    className="grid sm:grid-cols-3 lg:grid-cols-7 gap-2 items-end border-b border-[#EFE8D8] pb-4"
                  >
                    <input
                      type="text"
                      placeholder="City Name"
                      value={newCity.cityName}
                      onChange={(e) => setNewCity({ ...newCity, cityName: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DED4BA] text-xs"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Region"
                      value={newCity.region}
                      onChange={(e) => setNewCity({ ...newCity, region: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DED4BA] text-xs"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Country"
                      value={newCity.country}
                      onChange={(e) => setNewCity({ ...newCity, country: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DED4BA] text-xs"
                      required
                    />
                    <input
                      type="text"
                      placeholder="Windows TimeZone"
                      value={newCity.timeZone}
                      onChange={(e) => setNewCity({ ...newCity, timeZone: e.target.value })}
                      className="px-3 py-2 rounded-xl border border-[#DED4BA] text-xs"
                      required
                    />
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="Lat"
                      value={newCity.latitude}
                      onChange={(e) => setNewCity({ ...newCity, latitude: Number(e.target.value) })}
                      className="font-mono-num px-3 py-2 rounded-xl border border-[#DED4BA] text-xs"
                      required
                    />
                    <input
                      type="number"
                      step="0.000001"
                      placeholder="Lon"
                      value={newCity.longitude}
                      onChange={(e) => setNewCity({ ...newCity, longitude: Number(e.target.value) })}
                      className="font-mono-num px-3 py-2 rounded-xl border border-[#DED4BA] text-xs"
                      required
                    />
                    <button type="submit" className="py-2 rounded-full jetly-gold-btn text-xs font-bold">
                      Add City
                    </button>
                  </form>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[540px]">
                    <thead>
                      <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                        <th className="py-2">City</th>
                        <th className="py-2">Region / Country</th>
                        <th className="py-2">TimeZone</th>
                        <th className="py-2">Coordinates</th>
                        {isAdmin && <th className="py-2 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAD9]">
                      {cities.map((c) => (
                        <tr key={c.cityId}>
                          <td className="py-2.5 font-bold text-[#103222]">{c.cityName}</td>
                          <td className="py-2.5">
                            {c.region}, {c.country}
                          </td>
                          <td className="py-2.5 font-mono-num">{c.timeZone}</td>
                          <td className="py-2.5 font-mono-num">
                            {c.latitude}, {c.longitude}
                          </td>
                          {isAdmin && (
                            <td className="py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() =>
                                  adminApi
                                    .deleteCity(c.cityId)
                                    .then(() => {
                                      toast.success(`Deleted ${c.cityName}`);
                                      return loadAll();
                                    })
                                    .catch((err) => toast.error((err as Error).message))
                                }
                                className="text-rose-700 font-semibold hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          )}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={Boolean(editingSchedule)} onOpenChange={(open) => !open && setEditingSchedule(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Edit Schedule ({editingSchedule?.flightNumber})
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Update scheduled timestamps or record a last-minute operational adjustment.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdateSchedule} className="space-y-4">
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold mb-1">Scheduled Departure (UTC)</label>
                <input
                  type="datetime-local"
                  value={editSchedForm.scheduledDeparture}
                  onChange={(e) => setEditSchedForm({ ...editSchedForm, scheduledDeparture: e.target.value })}
                  className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Scheduled Arrival (UTC)</label>
                <input
                  type="datetime-local"
                  value={editSchedForm.scheduledArrival}
                  onChange={(e) => setEditSchedForm({ ...editSchedForm, scheduledArrival: e.target.value })}
                  className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Current Departure (Last-Minute Change)</label>
                <input
                  type="datetime-local"
                  value={editSchedForm.currentDeparture}
                  onChange={(e) => setEditSchedForm({ ...editSchedForm, currentDeparture: e.target.value })}
                  className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Current Arrival (Last-Minute Change)</label>
                <input
                  type="datetime-local"
                  value={editSchedForm.currentArrival}
                  onChange={(e) => setEditSchedForm({ ...editSchedForm, currentArrival: e.target.value })}
                  className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Status</label>
                <select
                  value={editSchedForm.status}
                  onChange={(e) => setEditSchedForm({ ...editSchedForm, status: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm bg-white"
                >
                  <option value="Scheduled">Scheduled</option>
                  <option value="Delayed">Delayed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Departed">Departed</option>
                  <option value="Arrived">Arrived</option>
                </select>
              </div>
            </div>
            <DialogFooter className="gap-2">
              <button
                type="button"
                onClick={() => setEditingSchedule(null)}
                className="px-4 py-2 rounded-full border border-[#DED4BA] text-xs font-bold text-[#103222]"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold">
                Save Schedule
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(inventorySchedule)} onOpenChange={(open) => !open && setInventorySchedule(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Seat Inventory ({inventorySchedule?.flightNumber} &bull;{' '}
              {inventorySchedule ? formatDateOnly(inventorySchedule.flightDate) : ''})
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Manage cabin capacity, smoking configuration, and base fares for this schedule.
            </DialogDescription>
          </DialogHeader>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[440px]">
              <thead>
                <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                  <th className="py-2">Cabin</th>
                  <th className="py-2">Smoking</th>
                  <th className="py-2">Available / Total</th>
                  <th className="py-2 text-right">Base Fare</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EAD9]">
                {inventories.map((i) => (
                  <tr key={i.inventoryId}>
                    <td className="py-2 font-bold text-[#103222]">{i.cabinClassName}</td>
                    <td className="py-2">{i.smokingOptionName}</td>
                    <td className="py-2 font-mono-num">
                      {i.availableSeats} / {i.totalSeats}
                    </td>
                    <td className="py-2 text-right font-mono-num font-semibold">{formatCurrency(i.baseFare)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {isAdmin && refData && (
            <form onSubmit={handleSaveInventory} className="grid sm:grid-cols-5 gap-2 items-end pt-3 border-t border-[#EFE8D8]">
              <div>
                <label className="block text-[11px] font-semibold mb-1">Cabin</label>
                <select
                  value={invForm.cabinClassId}
                  onChange={(e) => setInvForm({ ...invForm, cabinClassId: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#DED4BA] text-xs bg-white"
                >
                  {refData.cabinClasses.map((c) => (
                    <option key={c.cabinClassId} value={c.cabinClassId}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Smoking</label>
                <select
                  value={invForm.smokingOptionId}
                  onChange={(e) => setInvForm({ ...invForm, smokingOptionId: Number(e.target.value) })}
                  className="w-full px-2.5 py-2 rounded-xl border border-[#DED4BA] text-xs bg-white"
                >
                  {refData.smokingOptions.map((s) => (
                    <option key={s.smokingOptionId} value={s.smokingOptionId}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Total</label>
                <input
                  type="number"
                  min={0}
                  value={invForm.totalSeats}
                  onChange={(e) => setInvForm({ ...invForm, totalSeats: Number(e.target.value) })}
                  className="font-mono-num w-full px-2.5 py-2 rounded-xl border border-[#DED4BA] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Available</label>
                <input
                  type="number"
                  min={0}
                  value={invForm.availableSeats}
                  onChange={(e) => setInvForm({ ...invForm, availableSeats: Number(e.target.value) })}
                  className="font-mono-num w-full px-2.5 py-2 rounded-xl border border-[#DED4BA] text-xs"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold mb-1">Base Fare</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  value={invForm.baseFare}
                  onChange={(e) => setInvForm({ ...invForm, baseFare: Number(e.target.value) })}
                  className="font-mono-num w-full px-2.5 py-2 rounded-xl border border-[#DED4BA] text-xs"
                />
              </div>
              <div className="sm:col-span-5 flex justify-end pt-2">
                <button type="submit" className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold">
                  Upsert Seat Tier
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(passengerModalSchedule)}
        onOpenChange={(open) => {
          if (!open) {
            setPassengerModalSchedule(null);
            setPassengerManifest(null);
          }
        }}
      >
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="text-[11px] font-bold uppercase tracking-widest text-[#9A7B2C]">Flight Passenger Manifest</div>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              {passengerModalSchedule?.flightNumber} &bull; {passengerModalSchedule?.routeLabel} (
              {passengerModalSchedule ? formatDateOnly(passengerModalSchedule.flightDate) : ''})
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Confirmed and held reservations assigned to this operational flight leg.
            </DialogDescription>
          </DialogHeader>

          {loadingPassengers ? (
            <div className="space-y-3 py-4">
              <Skeleton className="h-16 w-full rounded-xl bg-[#E6DEC8]/60" />
              <Skeleton className="h-40 w-full rounded-xl bg-[#E6DEC8]/50" />
            </div>
          ) : passengerManifest ? (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-3">
                  <span className="block text-[11px] text-[#5C5B52] uppercase font-semibold">Flight Status</span>
                  <div className="mt-1">
                    <StatusBadge status={passengerManifest.status} />
                  </div>
                </div>
                <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-3">
                  <span className="block text-[11px] text-[#5C5B52] uppercase font-semibold">Active Booked Pax</span>
                  <span className="font-mono-num text-lg font-bold text-[#103222]">
                    {passengerManifest.totalBookedPassengers}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-3">
                  <span className="block text-[11px] text-[#5C5B52] uppercase font-semibold">Seats Available</span>
                  <span className="font-mono-num text-lg font-bold text-[#9A7B2C]">
                    {passengerManifest.totalAvailableSeats} / {passengerManifest.totalCapacitySeats}
                  </span>
                </div>
                <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-3">
                  <span className="block text-[11px] text-[#5C5B52] uppercase font-semibold">Total Bookings</span>
                  <span className="font-mono-num text-lg font-bold text-[#103222]">
                    {passengerManifest.passengers.length}
                  </span>
                </div>
              </div>

              {passengerManifest.passengers.length === 0 ? (
                <div className="rounded-2xl bg-[#FAF7F0] border border-[#E6DEC8] p-8 text-center text-sm text-[#5C5B52]">
                  No passengers have booked this flight schedule yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[660px]">
                    <thead>
                      <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                        <th className="py-2.5 pr-3">Passenger</th>
                        <th className="py-2.5 pr-3">Contact</th>
                        <th className="py-2.5 pr-3">Booking Code and Seat Tier</th>
                        <th className="py-2.5 pr-3">Travelers</th>
                        <th className="py-2.5 pr-3">Booking Status</th>
                        <th className="py-2.5 text-right">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DA]">
                      {passengerManifest.passengers.map((p) => (
                        <tr key={`${p.reservationId}-${p.direction}-${p.bookingCode}`}>
                          <td className="py-3 pr-3">
                            <div className="font-bold text-[#0E2D1F]">{p.fullName}</div>
                            <div className="font-mono-num text-xs text-[#4C534B]">ID: {p.userId}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <div>{p.email}</div>
                            <div className="font-mono-num text-xs text-[#4C534B]">{p.phone}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="font-mono-num font-bold text-[#0E2D1F]">
                              {p.bookingCode} ({p.direction})
                            </div>
                            <div className="text-xs text-[#4C534B]">
                              {p.cabinClassName} &bull; {p.smokingOptionName}
                            </div>
                          </td>
                          <td className="py-3 pr-3">
                            <div className="font-mono-num font-semibold">{p.totalPassengers} pax</div>
                            <div className="text-xs text-[#4C534B]">{p.passengerBreakdown}</div>
                          </td>
                          <td className="py-3 pr-3">
                            <StatusBadge status={p.reservationStatus} />
                          </td>
                          <td className="py-3 text-right">
                            <div className="mb-1 flex justify-end">
                              <StatusBadge status={p.paymentStatus} />
                            </div>
                            <div className="font-mono-num text-xs font-semibold text-[#2E3830]">
                              {formatCurrency(p.totalPaid > 0 ? p.totalPaid : p.totalAmount)}
                              {p.cardLast4 ? ` (•••• ${p.cardLast4})` : ''}
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
};
