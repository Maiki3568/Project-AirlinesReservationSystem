/**
 * Clerk and Administrator booking desk supporting assisted holds, payment collection,
 * and reservation cancellation with staff attribution.
 */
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
          <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Clerk and Admin Desk</p>
          <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">
            Admin Booking and Ticket Management
          </h1>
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
            <form onSubmit={handleBookForUser} className="jetly-card rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">Book Ticket for User</h2>
              <div className="grid sm:grid-cols-2 xl:grid-cols-12 gap-4 items-end">
                <div className="xl:col-span-3">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Select User</label>
                  <select
                    value={selectedCustomerId}
                    onChange={(e) => setSelectedCustomerId(e.target.value)}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                  >
                    {customers.map((c) => (
                      <option key={c.userId} value={c.userId}>
                        {c.firstName} {c.lastName} ({c.userId})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="xl:col-span-3">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Flight and Route Schedule</label>
                  <select
                    value={selectedScheduleId}
                    onChange={(e) => setSelectedScheduleId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                  >
                    {schedules.map((s) => (
                      <option key={s.scheduleId} value={s.scheduleId}>
                        {s.flightNumber} ({s.routeLabel.replace(/->/g, '→')}) &bull; {s.flightDate}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="xl:col-span-3">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Cabin and Smoking</label>
                  <select
                    value={selectedInventoryId}
                    onChange={(e) => setSelectedInventoryId(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                  >
                    {tiers.map((t) => (
                      <option key={t.inventoryId} value={t.inventoryId}>
                        {t.cabinClassName} - {t.smokingOptionName} ({t.availableSeats} left, ${t.baseFare})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="xl:col-span-3 min-w-0">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Adults / Mode</label>
                  <div className="flex gap-2 min-w-0">
                    <input
                      type="number"
                      min={1}
                      max={9}
                      value={adultQty}
                      onChange={(e) => setAdultQty(Number(e.target.value))}
                      className="font-mono-num w-16 shrink-0 px-2.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                    />
                    <select
                      value={bookAction}
                      onChange={(e) => setBookAction(e.target.value as 'Buy' | 'Block')}
                      className="flex-1 min-w-0 px-3 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px] bg-white"
                    >
                      <option value="Block">Hold</option>
                      <option value="Buy">Pay and Issue</option>
                    </select>
                  </div>
                </div>

                <div className="sm:col-span-2 xl:col-span-12 flex justify-end">
                  <button
                    type="submit"
                    className="px-6 py-2.5 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold inline-flex items-center justify-center gap-2"
                  >
                    <Plus className="w-4 h-4" />
                    {bookAction === 'Buy' ? 'Proceed to Payment' : 'Hold Seats'}
                  </button>
                </div>
              </div>
            </form>

            <div className="jetly-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-bold text-[#0E2D1F]">User Ticket Reservations</h2>
                <div className="flex flex-wrap gap-2.5">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#5C5B52] absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Search Booking ID or Passenger"
                      className="pl-10 pr-3.5 py-2 min-h-[40px] rounded-xl border border-[#D8CEB4] text-sm w-64 sm:w-72"
                    />
                  </div>
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="px-3.5 py-2 min-h-[40px] rounded-xl border border-[#D8CEB4] text-sm bg-white"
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
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                  <Skeleton className="h-12 w-full rounded-xl bg-[#E4DCC6]/60" />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm min-w-[780px]">
                    <thead>
                      <tr className="border-b border-[#E4DCC6] text-xs font-bold text-[#4C534B] uppercase tracking-wider">
                        <th className="py-3 pr-3">Booking / Ticket</th>
                        <th className="py-3 pr-3">Passenger</th>
                        <th className="py-3 pr-3">Flight and Route</th>
                        <th className="py-3 pr-3">Date and Class</th>
                        <th className="py-3 pr-3">Total</th>
                        <th className="py-3 pr-3">Status</th>
                        <th className="py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE9DA]">
                      {reservations.map((r) => {
                        const code = r.confirmationNumber || r.blockingNumber || r.cancellationNumber || `#${r.reservationId}`;
                        const first = r.legs[0];
                        const last = r.legs[r.legs.length - 1];
                        return (
                          <tr key={r.reservationId}>
                            <td className="py-3.5 pr-3 font-mono-num">
                              <div className="font-bold text-[#0E2D1F]">{code}</div>
                              {r.ticketNumber && <div className="text-xs font-semibold text-[#745815]">{r.ticketNumber}</div>}
                              {r.processedByUserId && (
                                <div className="text-xs text-[#4C534B]">Staff: {r.processedByUserId}</div>
                              )}
                            </td>
                            <td className="py-3.5 pr-3">
                              <div className="font-semibold text-[#0E2D1F]">{r.customerName}</div>
                              <div className="font-mono-num text-xs text-[#4C534B]">{r.userId}</div>
                            </td>
                            <td className="py-3.5 pr-3 font-medium text-[#183024]">
                              {first
                                ? `${r.legs.map((l) => l.flightNumber).join('+')} (${first.originCity.split(' (')[0]} → ${last.destinationCity.split(' (')[0]})`
                                : '-'}
                            </td>
                            <td className="py-3.5 pr-3 font-mono-num">
                              {first ? `${formatDateOnly(first.flightDate)} • ${first.cabinClassName}` : '-'}
                            </td>
                            <td className="py-3.5 pr-3 font-mono-num font-bold text-[#745815]">
                              {formatCurrency(r.totalAmount)}
                            </td>
                            <td className="py-3.5 pr-3">
                              <StatusBadge status={r.status} />
                            </td>
                            <td className="py-3.5 text-right space-x-2 whitespace-nowrap">
                              {r.status === 'Blocked' && r.blockingNumber && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPayError(null);
                                    setPayTarget(r);
                                  }}
                                  className="px-3 py-1.5 min-h-[36px] rounded-lg text-emerald-800 hover:bg-emerald-50 font-bold"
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
                                  className="px-3 py-1.5 min-h-[36px] rounded-lg text-rose-700 hover:bg-rose-50 font-bold"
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
            submitLabel="Authorize Payment and Issue Ticket"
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
