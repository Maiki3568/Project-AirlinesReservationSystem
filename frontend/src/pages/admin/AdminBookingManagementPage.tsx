import React, { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSidebar } from '../../components/AdminSidebar';
import { StatusBadge } from '../../components/StatusBadge';
import { Skeleton } from '../../components/ui/skeleton';
import { adminApi } from '../../services/adminApi';
import { flightApi } from '../../services/flightApi';
import { AdminUser, ReferenceData, ReservationDetail, ScheduleAdmin, SeatTier } from '../../types';
import { formatCurrency, formatDateOnly } from '../../utils/formatters';

export const AdminBookingManagementPage: React.FC = () => {
  const [reservations, setReservations] = useState<ReservationDetail[]>([]);
  const [customers, setCustomers] = useState<AdminUser[]>([]);
  const [schedules, setSchedules] = useState<ScheduleAdmin[]>([]);
  const [tiers, setTiers] = useState<SeatTier[]>([]);
  const [refData, setRefData] = useState<ReferenceData | null>(null);

  const [selectedCustomerId, setSelectedCustomerId] = useState('');
  const [selectedScheduleId, setSelectedScheduleId] = useState(0);
  const [selectedInventoryId, setSelectedInventoryId] = useState(0);
  const [bookAction, setBookAction] = useState<'Buy' | 'Block'>('Buy');
  const [adultQty, setAdultQty] = useState(1);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadReservations = async () => {
    setLoading(true);
    try {
      const list = await adminApi.getReservations(search, statusFilter);
      setReservations(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    Promise.all([adminApi.getUsers(), adminApi.getSchedules(), flightApi.getReferenceData()])
      .then(([us, sc, rd]) => {
        const custs = us.filter((u) => u.roles.includes('Customer'));
        setCustomers(custs);
        setSchedules(sc);
        setRefData(rd);
        if (custs.length > 0) setSelectedCustomerId(custs[0].userId);
        if (sc.length > 0) setSelectedScheduleId(sc[0].scheduleId);
      })
      .catch((err) => setError((err as Error).message));
  }, []);

  useEffect(() => {
    loadReservations();
  }, [search, statusFilter]);

  useEffect(() => {
    if (!selectedScheduleId) return;
    adminApi
      .getScheduleInventory(selectedScheduleId)
      .then((list) => {
        setTiers(list);
        if (list.length > 0) setSelectedInventoryId(list[0].inventoryId);
      })
      .catch((err) => setError((err as Error).message));
  }, [selectedScheduleId]);

  const handleBookForUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    const adultTypeId = refData?.passengerTypes.find((p) => p.code === 'ADULT')?.passengerTypeId || 1;
    try {
      const created = await adminApi.bookForCustomer({
        customerUserId: selectedCustomerId,
        action: bookAction,
        tripType: 'OneWay',
        onwardInventoryIds: [selectedInventoryId],
        returnInventoryIds: [],
        passengers: [{ passengerTypeId: adultTypeId, quantity: adultQty }],
      });
      const msg = `Reservation created for ${created.customerName} (${created.confirmationNumber || created.blockingNumber}).`;
      setNotice(msg);
      toast.success(msg);
      await loadReservations();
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
          <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Clerk &amp; Admin Desk</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#103222]">
            Admin Booking &amp; Ticket Management
          </h1>
        </div>
      </section>

      <div className="jetly-page-container py-6 space-y-5">
        {notice && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-900">
            {notice}
          </div>
        )}
        {error && (
          <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-900">
            {error}
          </div>
        )}

        <div className="flex flex-col lg:flex-row gap-6">
          <AdminSidebar />

          <div className="flex-1 space-y-6 min-w-0">
            <form onSubmit={handleBookForUser} className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="font-display text-xl font-bold text-[#103222]">Book Ticket for User</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold mb-1">Select User</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-xs bg-white"
                  >
                    {customers.map((c) => (
                      <option key={c.userId} value={c.userId}>
                        {c.firstName} {c.lastName} ({c.userId})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="lg:col-span-2">
                  <label className="block text-xs font-semibold mb-1">Flight &amp; Route Schedule</label>
                  <select
                    value={selectedScheduleId}
                    onChange={(e) => setSelectedScheduleId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-xs bg-white"
                  >
                    {schedules.map((s) => (
                      <option key={s.scheduleId} value={s.scheduleId}>
                        {s.flightNumber} ({s.routeLabel}) &bull; {s.flightDate}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Cabin &amp; Smoking</label>
                  <select
                    value={selectedInventoryId}
                    onChange={(e) => setSelectedInventoryId(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-xs bg-white"
                  >
                    {tiers.map((t) => (
                      <option key={t.inventoryId} value={t.inventoryId}>
                        {t.cabinClassName} - {t.smokingOptionName} ({t.availableSeats} left, ${t.baseFare})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Adults / Type</label>
                  <div className="flex gap-1.5">
                    <input
                      type="number"
                      min={1}
                      max={9}
                      value={adultQty}
                      onChange={(e) => setAdultQty(Number(e.target.value))}
                      className="font-mono-num w-14 px-2 py-2 rounded-xl border border-[#DED4BA] text-xs"
                    />
                    <select
                      value={bookAction}
                      onChange={(e) => setBookAction(e.target.value as 'Buy' | 'Block')}
                      className="flex-1 px-2 py-2 rounded-xl border border-[#DED4BA] text-xs bg-white"
                    >
                      <option value="Buy">Buy</option>
                      <option value="Block">Block</option>
                    </select>
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full jetly-gold-btn text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    Book Ticket
                  </button>
                </div>
              </div>
            </form>

            <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl font-bold text-[#103222]">User Ticket Reservations</h2>
                <div className="flex flex-wrap gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#757268] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search Booking ID or Passenger"
                      className="pl-8 pr-3 py-1.5 rounded-xl border border-[#DED4BA] text-xs"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-[#DED4BA] text-xs bg-white"
                  >
                    <option value="">All Statuses</option>
                    <option value="Confirmed">Confirmed</option>
                    <option value="Blocked">Blocked</option>
                    <option value="Cancelled">Cancelled</option>
                  </select>
                </div>
              </div>

              {loading ? (
                <div className="space-y-2.5">
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E6DEC8]/60" />
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E6DEC8]/60" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead>
                      <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                        <th className="py-2 pr-3">Booking Code</th>
                        <th className="py-2 pr-3">Passenger</th>
                        <th className="py-2 pr-3">Flight &amp; Route</th>
                        <th className="py-2 pr-3">Date &amp; Class</th>
                        <th className="py-2 pr-3">Total</th>
                        <th className="py-2 pr-3">Status</th>
                        <th className="py-2 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F0EAD9]">
                      {reservations.map((r) => {
                        const code = r.confirmationNumber || r.blockingNumber || r.cancellationNumber || `#${r.reservationId}`;
                        const first = r.legs[0];
                        const last = r.legs[r.legs.length - 1];
                        return (
                          <tr key={r.reservationId}>
                            <td className="py-3 pr-3 font-mono-num font-bold text-[#103222]">{code}</td>
                            <td className="py-3 pr-3">
                              <div className="font-semibold">{r.customerName}</div>
                              <div className="font-mono-num text-[11px] text-[#5C5B52]">{r.userId}</div>
                            </td>
                            <td className="py-3 pr-3">
                              {first
                                ? `${r.legs.map((l) => l.flightNumber).join('+')} (${first.originCity.split(' (')[0]} -> ${last.destinationCity.split(' (')[0]})`
                                : '-'}
                            </td>
                            <td className="py-3 pr-3 font-mono-num">
                              {first ? `${formatDateOnly(first.flightDate)} • ${first.cabinClassName}` : '-'}
                            </td>
                            <td className="py-3 pr-3 font-mono-num font-bold text-[#9A7B2C]">
                              {formatCurrency(r.totalAmount)}
                            </td>
                            <td className="py-3 pr-3">
                              <StatusBadge status={r.status} />
                            </td>
                            <td className="py-3 text-right space-x-2 whitespace-nowrap">
                              {r.status === 'Blocked' && r.blockingNumber && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    adminApi
                                      .confirmReservation(r.blockingNumber!)
                                      .then(() => {
                                        toast.success(`Confirmed ${r.blockingNumber}`);
                                        return loadReservations();
                                      })
                                      .catch((err) => {
                                        const msg = (err as Error).message;
                                        setError(msg);
                                        toast.error(msg);
                                      })
                                  }
                                  className="text-emerald-800 font-bold hover:underline"
                                >
                                  Confirm
                                </button>
                              )}
                              {r.status !== 'Cancelled' && (r.confirmationNumber || r.blockingNumber) && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    adminApi
                                      .cancelReservation((r.confirmationNumber || r.blockingNumber)!)
                                      .then(() => {
                                        toast.success('Reservation cancelled');
                                        return loadReservations();
                                      })
                                      .catch((err) => {
                                        const msg = (err as Error).message;
                                        setError(msg);
                                        toast.error(msg);
                                      })
                                  }
                                  className="text-rose-700 font-bold hover:underline"
                                >
                                  Cancel
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
