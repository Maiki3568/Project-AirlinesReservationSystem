import React, { useEffect, useState } from 'react';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AdminSidebar } from '../../components/AdminSidebar';
import { HoldCountdown } from '../../components/HoldCountdown';
import { PaymentCardForm } from '../../components/PaymentCardForm';
import { StatusBadge } from '../../components/StatusBadge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../components/ui/dialog';
import { Skeleton } from '../../components/ui/skeleton';
import { adminApi } from '../../services/adminApi';
import { flightApi } from '../../services/flightApi';
import {
  AdminUser,
  PaymentCardInput,
  ReferenceData,
  ReservationDetail,
  ScheduleAdmin,
  SeatTier,
} from '../../types';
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
  const [bookAction, setBookAction] = useState<'Buy' | 'Block'>('Block');
  const [adultQty, setAdultQty] = useState(1);

  const [buyModalOpen, setBuyModalOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<ReservationDetail | null>(null);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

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

  const selectedTier = tiers.find((t) => t.inventoryId === selectedInventoryId);
  const estimatedBuyTotal = selectedTier ? Math.round(selectedTier.baseFare * adultQty * 1.1 * 100) / 100 : 0;

  const handleBookForUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    if (bookAction === 'Buy') {
      setPayError(null);
      setBuyModalOpen(true);
      return;
    }

    const adultTypeId = refData?.passengerTypes.find((p) => p.code === 'ADULT')?.passengerTypeId || 1;
    try {
      const created = await adminApi.bookForCustomer({
        customerUserId: selectedCustomerId,
        action: 'Block',
        tripType: 'OneWay',
        onwardInventoryIds: [selectedInventoryId],
        returnInventoryIds: [],
        passengers: [{ passengerTypeId: adultTypeId, quantity: adultQty }],
      });
      const msg = `Hold created for ${created.customerName} (${created.blockingNumber}).`;
      setNotice(msg);
      toast.success(msg);
      await loadReservations();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const handleAdminBuySubmit = async (payment: PaymentCardInput, idempotencyKey: string) => {
    const adultTypeId = refData?.passengerTypes.find((p) => p.code === 'ADULT')?.passengerTypeId || 1;
    setPayError(null);
    setPayBusy(true);
    try {
      const created = await adminApi.bookForCustomer({
        customerUserId: selectedCustomerId,
        action: 'Buy',
        tripType: 'OneWay',
        onwardInventoryIds: [selectedInventoryId],
        returnInventoryIds: [],
        passengers: [{ passengerTypeId: adultTypeId, quantity: adultQty }],
        idempotencyKey,
        payment,
      });
      setBuyModalOpen(false);
      const msg = `Ticket issued for ${created.customerName} (${created.ticketNumber || created.confirmationNumber}).`;
      setNotice(msg);
      toast.success(msg);
      await loadReservations();
    } catch (err) {
      const msg = (err as Error).message;
      setPayError(msg);
      toast.error(msg);
      await loadReservations();
      throw err;
    } finally {
      setPayBusy(false);
    }
  };

  const handleAdminPayHoldSubmit = async (payment: PaymentCardInput, idempotencyKey: string) => {
    if (!payTarget?.blockingNumber) return;
    setPayError(null);
    setPayBusy(true);
    try {
      const paid = await adminApi.payReservation({
        reservationCode: payTarget.blockingNumber,
        idempotencyKey,
        payment,
      });
      setPayTarget(null);
      const msg = `Payment completed for ${paid.customerName}. Ticket: ${paid.ticketNumber}.`;
      setNotice(msg);
      toast.success(msg);
      await loadReservations();
    } catch (err) {
      const msg = (err as Error).message;
      setPayError(msg);
      toast.error(msg);
      await loadReservations();
      throw err;
    } finally {
      setPayBusy(false);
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
                  <label className="block text-xs font-semibold mb-1">Adults / Mode</label>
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
                      <option value="Block">Hold</option>
                      <option value="Buy">Pay &amp; Issue</option>
                    </select>
                  </div>
                </div>

                <div>
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-full jetly-gold-btn text-xs font-bold inline-flex items-center justify-center gap-1"
                  >
                    <Plus className="w-4 h-4" />
                    {bookAction === 'Buy' ? 'Proceed to Payment' : 'Hold Seats'}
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
                    <option value="Blocked">Blocked (Held)</option>
                    <option value="Expired">Expired</option>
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
                  <table className="w-full text-left text-xs min-w-[740px]">
                    <thead>
                      <tr className="border-b border-[#E6DEC8] text-[#5C5B52] uppercase">
                        <th className="py-2 pr-3">Booking / Ticket</th>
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
                            <td className="py-3 pr-3 font-mono-num">
                              <div className="font-bold text-[#103222]">{code}</div>
                              {r.ticketNumber && <div className="text-[11px] text-[#9A7B2C]">{r.ticketNumber}</div>}
                              {r.processedByUserId && (
                                <div className="text-[10px] text-[#5C5B52]">Staff: {r.processedByUserId}</div>
                              )}
                            </td>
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
                                  onClick={() => {
                                    setPayError(null);
                                    setPayTarget(r);
                                  }}
                                  className="text-emerald-800 font-bold hover:underline"
                                >
                                  Collect Payment
                                </button>
                              )}
                              {r.status !== 'Cancelled' && r.status !== 'Expired' && (r.confirmationNumber || r.blockingNumber) && (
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

      <Dialog open={buyModalOpen} onOpenChange={setBuyModalOpen}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Staff Assisted Payment
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Server will compute exact fare, dynamic pricing rule, and taxes upon card authorization.
            </DialogDescription>
          </DialogHeader>
          <PaymentCardForm
            amount={estimatedBuyTotal}
            busy={payBusy}
            serverError={payError}
            submitLabel="Authorize Payment & Issue Ticket"
            onSubmit={handleAdminBuySubmit}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(payTarget)} onOpenChange={(open) => !open && setPayTarget(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Collect Hold Payment
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Customer: <strong>{payTarget?.customerName}</strong> &bull; Hold{' '}
              <strong className="font-mono-num">{payTarget?.blockingNumber}</strong>
            </DialogDescription>
          </DialogHeader>
          {payTarget && (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs bg-[#FAF7F0] border border-[#E6DEC8] p-3 rounded-xl">
                <span>Hold Window</span>
                <HoldCountdown
                  expiresAtUtc={payTarget.holdExpiresAtUtc}
                  confirmByDate={payTarget.confirmByDate}
                />
              </div>
              <PaymentCardForm
                amount={payTarget.totalAmount}
                busy={payBusy}
                serverError={payError}
                defaultCardholderName={payTarget.customerName}
                onSubmit={handleAdminPayHoldSubmit}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
