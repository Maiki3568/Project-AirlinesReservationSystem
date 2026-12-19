/**
 * Customer trip management dashboard supporting ticket status lookup, hold payment, e-tickets,
 * rescheduling with fare difference settlement, and policy-bound cancellations.
 */
import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, CreditCard, RefreshCw, Search, Ticket } from 'lucide-react';
import { toast } from 'sonner';
import { AccountSidebar } from '../components/AccountSidebar';
import { CancellationPolicyTable } from '../components/CancellationPolicyTable';
import { DelayAlertBanner } from '../components/DelayAlertBanner';
import { ETicketModal } from '../components/ETicketModal';
import { HoldCountdown } from '../components/HoldCountdown';
import { PaymentCardForm } from '../components/PaymentCardForm';
import { StatusBadge } from '../components/StatusBadge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../components/ui/dialog';
import { Skeleton } from '../components/ui/skeleton';
import { useAuth } from '../context/AuthContext';
import { ApiError } from '../services/api';
import { flightApi } from '../services/flightApi';
import { reservationApi } from '../services/reservationApi';
import {
  CancelPreview,
  City,
  ItineraryOption,
  PaymentCardInput,
  ReferenceData,
  ReservationDetail,
} from '../types';
import { formatCurrency, formatDateOnly, formatDateTime, formatDuration, formatTimeOnly } from '../utils/formatters';

export const MyBookingsPage: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [reservations, setReservations] = useState<ReservationDetail[]>([]);
  const [refData, setRefData] = useState<ReferenceData | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [lookupCode, setLookupCode] = useState(() => searchParams.get('code') || '');
  const [lookedUp, setLookedUp] = useState<ReservationDetail | null>(null);

  const [loading, setLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [payTarget, setPayTarget] = useState<ReservationDetail | null>(null);
  const [payBusy, setPayBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  const [eTicketTarget, setETicketTarget] = useState<ReservationDetail | null>(null);
  const [cancelPreview, setCancelPreview] = useState<CancelPreview | null>(null);

  const [rescheduleTarget, setRescheduleTarget] = useState<ReservationDetail | null>(null);
  const [newDepartureDate, setNewDepartureDate] = useState('');
  const [newReturnDate, setNewReturnDate] = useState('');
  const [onwardSearchOptions, setOnwardSearchOptions] = useState<ItineraryOption[]>([]);
  const [returnSearchOptions, setReturnSearchOptions] = useState<ItineraryOption[]>([]);
  const [chosenNewOnward, setChosenNewOnward] = useState<ItineraryOption | null>(null);
  const [chosenNewReturn, setChosenNewReturn] = useState<ItineraryOption | null>(null);
  const [reschedBusy, setReschedBusy] = useState(false);
  const [reschedError, setReschedError] = useState<string | null>(null);
  const [cities, setCities] = useState<City[]>([]);

  const loadBookings = async () => {
    setLoading(true);
    try {
      const list = await reservationApi.getMyReservations(statusFilter || undefined);
      setReservations(list);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [statusFilter]);

  useEffect(() => {
    flightApi.getCities().then(setCities).catch(() => {});
    flightApi.getReferenceData().then(setRefData).catch(() => {});
    const initialCode = searchParams.get('code');
    if (initialCode) {
      handleLookupCode(initialCode, true);
    }
  }, []);

  const handleLookupCode = async (codeToSearch: string, redirectOn404 = false) => {
    if (!codeToSearch.trim()) return;
    setError(null);
    setBannerMsg(null);
    try {
      const res = await reservationApi.getStatusByCode(codeToSearch.trim());
      setLookedUp(res);
    } catch (err) {
      setLookedUp(null);
      if (redirectOn404 && err instanceof ApiError && err.status === 404) {
        navigate('/404', {
          replace: true,
          state: {
            title: 'Ticket Reference Not Found',
            message: `No reservation matching "${codeToSearch.trim()}" was found.`,
          },
        });
        return;
      }
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const handlePayHoldSubmit = async (payment: PaymentCardInput, idempotencyKey: string) => {
    if (!payTarget?.blockingNumber) return;
    setPayError(null);
    setPayBusy(true);
    try {
      const updated = await reservationApi.payTicket({
        reservationCode: payTarget.blockingNumber,
        idempotencyKey,
        payment,
      });
      setPayTarget(null);
      const msg = `Payment succeeded! Ticket ${updated.ticketNumber} (${updated.confirmationNumber}) issued. +${updated.skyMilesChanged || 0} SkyMiles.`;
      setBannerMsg(msg);
      toast.success(msg);
      await loadBookings();
      await refreshUser();
      setETicketTarget(updated);
    } catch (err) {
      const msg = (err as Error).message;
      setPayError(msg);
      toast.error(msg);
      await loadBookings();
      throw err;
    } finally {
      setPayBusy(false);
    }
  };

  const openCancelModal = async (r: ReservationDetail) => {
    const code = r.confirmationNumber || r.blockingNumber;
    if (!code) return;
    setError(null);
    try {
      const preview = await reservationApi.getCancelPreview(code);
      setCancelPreview(preview);
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const handleConfirmCancel = async () => {
    if (!cancelPreview) return;
    const code = cancelPreview.reservation.confirmationNumber || cancelPreview.reservation.blockingNumber;
    if (!code) return;
    setError(null);
    try {
      const res = await reservationApi.cancelTicket(code);
      setCancelPreview(null);
      const msg = `Reservation cancelled (${res.cancellationNumber}).${
        res.refundAmount && res.refundAmount > 0 ? ` Refunded ${formatCurrency(res.refundAmount)}.` : ''
      }`;
      setBannerMsg(msg);
      toast.success(msg);
      await loadBookings();
      await refreshUser();
    } catch (err) {
      const msg = (err as Error).message;
      setError(msg);
      toast.error(msg);
    }
  };

  const openRescheduleModal = (r: ReservationDetail) => {
    setRescheduleTarget(r);
    setOnwardSearchOptions([]);
    setReturnSearchOptions([]);
    setChosenNewOnward(null);
    setChosenNewReturn(null);
    setReschedError(null);
    const firstOnward = r.legs.find((l) => l.direction === 'Onward');
    const firstReturn = r.legs.find((l) => l.direction === 'Return');
    setNewDepartureDate(firstOnward?.flightDate || '');
    setNewReturnDate(firstReturn?.flightDate || '');
  };

  const searchRescheduleFlights = async () => {
    if (!rescheduleTarget) return;
    setReschedError(null);
    try {
      const rd = refData || (await flightApi.getReferenceData());
      const onwardLegs = rescheduleTarget.legs.filter((l) => l.direction === 'Onward');
      const firstLeg = onwardLegs[0];
      const lastLeg = onwardLegs[onwardLegs.length - 1];
      const originCityName = firstLeg.originCity.split(' (')[0];
      const destCityName = lastLeg.destinationCity.split(' (')[0];
      const originMatch = cities.find((c) => c.cityName === originCityName);
      const destMatch = cities.find((c) => c.cityName === destCityName);
      if (!originMatch || !destMatch) {
        setReschedError('Unable to match origin/destination cities for rescheduling.');
        return;
      }

      const cabinId =
        rd.cabinClasses.find((c) => c.code === firstLeg.cabinClassCode)?.cabinClassId ||
        rd.cabinClasses[0].cabinClassId;
      const smokingId =
        rd.smokingOptions.find((s) => s.code === firstLeg.smokingOptionCode)?.smokingOptionId ||
        rd.smokingOptions[0].smokingOptionId;

      const res = await flightApi.searchFlights({
        originCityId: originMatch.cityId,
        destinationCityId: destMatch.cityId,
        cabinClassId: cabinId,
        smokingOptionId: smokingId,
        tripType: rescheduleTarget.tripType,
        departureDate: newDepartureDate,
        returnDate: rescheduleTarget.tripType === 'RoundTrip' ? newReturnDate : null,
        passengers: rescheduleTarget.passengers.map((p) => ({
          passengerTypeId: p.passengerTypeId,
          quantity: p.quantity,
        })),
      });

      setOnwardSearchOptions(res.onwardOptions);
      setReturnSearchOptions(res.returnOptions);
      if (res.onwardOptions.length === 0 || (rescheduleTarget.tripType === 'RoundTrip' && res.returnOptions.length === 0)) {
        toast.info('No available seats were found for the selected date(s).');
      }
    } catch (err) {
      const msg = (err as Error).message;
      setReschedError(msg);
      toast.error(msg);
    }
  };

  const taxRatePercent = Number(
    refData?.airlinePolicies.find((p) => p.policyKey === 'TaxRatePercent')?.policyValue || '10'
  );
  const rescheduleFee = Number(
    refData?.airlinePolicies.find((p) => p.policyKey === 'RescheduleFee')?.policyValue || '25'
  );

  const computedRescheduleGrandTotal = (() => {
    if (!rescheduleTarget || !chosenNewOnward) return 0;
    const baseSum = chosenNewOnward.totalFare + (chosenNewReturn?.totalFare || 0);
    const discounted = baseSum * (1 - (rescheduleTarget.promotionDiscountPercent || 0) / 100);
    const withTax = Math.round(discounted * (1 + taxRatePercent / 100) * 100) / 100;
    return Math.round((withTax + rescheduleFee) * 100) / 100;
  })();

  const computedRescheduleDiff = rescheduleTarget && chosenNewOnward
    ? Math.round((computedRescheduleGrandTotal - rescheduleTarget.totalAmount) * 100) / 100
    : 0;

  const submitReschedule = async (payment?: PaymentCardInput, idempotencyKey?: string) => {
    if (!rescheduleTarget?.confirmationNumber || !chosenNewOnward) return;
    if (rescheduleTarget.tripType === 'RoundTrip' && !chosenNewReturn) return;
    setReschedError(null);
    setReschedBusy(true);
    try {
      const updated = await reservationApi.rescheduleTicket({
        confirmationNumber: rescheduleTarget.confirmationNumber,
        newOnwardInventoryIds: chosenNewOnward.legs.map((l) => l.inventoryId),
        newReturnInventoryIds: chosenNewReturn ? chosenNewReturn.legs.map((l) => l.inventoryId) : [],
        idempotencyKey,
        payment: payment || null,
      });
      setRescheduleTarget(null);
      const diff = updated.priceDifferencePaidOrRefunded || 0;
      const diffMsg =
        diff > 0
          ? ` Charged ${formatCurrency(diff)} fare and change difference.`
          : diff < 0
          ? ` Refunded ${formatCurrency(Math.abs(diff))} difference.`
          : '';
      const msg = `Rescheduled! New Confirmation: ${updated.confirmationNumber}, Ticket: ${updated.ticketNumber}.${diffMsg}`;
      setBannerMsg(msg);
      toast.success(msg);
      await loadBookings();
      await refreshUser();
    } catch (err) {
      const msg = (err as Error).message;
      setReschedError(msg);
      toast.error(msg);
      if (payment) throw err;
    } finally {
      setReschedBusy(false);
    }
  };

  const renderReservationCard = (r: ReservationDetail) => {
    const delayedLeg = r.legs.find((l) => l.hasLastMinuteChange || l.flightStatus === 'Delayed');
    return (
      <div key={r.reservationId} className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
        {r.hasAnyLastMinuteChange && r.status !== 'Expired' && r.status !== 'Cancelled' && (
          <DelayAlertBanner
            compact
            flightNumber={delayedLeg?.flightNumber}
            routeLabel={delayedLeg ? `${delayedLeg.originCity} -> ${delayedLeg.destinationCity}` : undefined}
            notice="One or more legs in this reservation have an updated departure or arrival schedule. Check highlighted times below."
            scheduledDeparture={delayedLeg ? formatTimeOnly(delayedLeg.originLocalDeparture) : null}
            updatedDeparture={
              delayedLeg?.originLocalCurrentDeparture ? formatTimeOnly(delayedLeg.originLocalCurrentDeparture) : null
            }
            scheduledArrival={delayedLeg ? formatTimeOnly(delayedLeg.destinationLocalArrival) : null}
            updatedArrival={
              delayedLeg?.destinationLocalCurrentArrival ? formatTimeOnly(delayedLeg.destinationLocalCurrentArrival) : null
            }
          />
        )}

        {r.status === 'Blocked' && (
          <div className="rounded-xl bg-[#FEF3C7]/85 border border-[#E5C068] px-4 py-3.5 flex flex-wrap items-center justify-between gap-2.5 text-xs sm:text-sm text-[#78350F]">
            <div>
              <strong>Not Ticketed — Awaiting Payment:</strong>{' '}
              Complete card payment before expiry to issue your e-ticket and earn SkyMiles.
            </div>
            <HoldCountdown
              expiresAtUtc={r.holdExpiresAtUtc}
              confirmByDate={r.confirmByDate}
              onExpired={loadBookings}
            />
          </div>
        )}

        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EFE8D8] pb-3.5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {r.ticketNumber && (
                <span className="font-mono-num text-sm font-bold text-[#0E2D1F] bg-emerald-50 border border-emerald-300 px-3 py-0.5 rounded-full">
                  Ticket: {r.ticketNumber}
                </span>
              )}
              {r.confirmationNumber && (
                <span className="font-mono-num text-sm sm:text-[15px] font-bold text-[#0E2D1F]">
                  PNR: {r.confirmationNumber}
                </span>
              )}
              {r.blockingNumber && (
                <span className="font-mono-num text-sm sm:text-[15px] font-bold text-[#745815]">
                  Hold: {r.blockingNumber}
                </span>
              )}
              {r.cancellationNumber && (
                <span className="font-mono-num text-sm font-bold text-rose-800">
                  Ref: {r.cancellationNumber}
                </span>
              )}
              <StatusBadge status={r.status} />
            </div>
            <p className="text-xs sm:text-sm text-[#4C534B]">
              {r.tripType} &bull; Booked <span className="font-mono-num">{formatDateTime(r.bookingDate)}</span>
              {r.status === 'Blocked' && r.confirmByDate && (
                <span className="ml-2 font-bold text-[#745815] font-mono-num">
                  &bull; Deadline {formatDateOnly(r.confirmByDate)}
                </span>
              )}
            </p>
          </div>

          <div className="w-full sm:w-auto flex sm:block items-baseline justify-between pt-2 sm:pt-0 border-t sm:border-t-0 border-[#EFE8D8]/70 sm:text-right">
            <span className="text-xs sm:text-sm font-medium text-[#4C534B]">Total Amount</span>
            <div>
              <div className="font-mono-num text-xl font-bold text-[#0E2D1F]">{formatCurrency(r.totalAmount)}</div>
              {r.refundAmount !== null && r.refundAmount !== undefined && (
                <div className="font-mono-num text-xs font-semibold text-emerald-800">
                  Refunded: {formatCurrency(r.refundAmount)}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-3">
          {r.legs.map((leg) => (
            <div
              key={leg.legId}
              className={`rounded-xl p-4 border ${
                leg.hasLastMinuteChange ? 'bg-amber-50/80 border-amber-300' : 'bg-[#FAF7F0] border-[#E4DCC6]'
              } flex flex-wrap items-center justify-between gap-3 text-sm`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 font-bold text-[#0E2D1F]">
                  <span className="px-2.5 py-0.5 rounded bg-[#0E2D1F] text-[#FAF7F0] text-xs uppercase tracking-wider">
                    {leg.direction}
                  </span>
                  <span className="font-mono-num">{leg.flightNumber}</span>
                  <span>
                    {leg.originCity} → {leg.destinationCity}
                  </span>
                  <StatusBadge status={leg.flightStatus} />
                </div>
                <div className="mt-1.5 text-xs sm:text-sm text-[#4C534B]">
                  Date: <span className="font-mono-num font-medium">{formatDateOnly(leg.flightDate)}</span> &bull; {leg.cabinClassName} ({leg.smokingOptionName})
                </div>
              </div>

              <div className="sm:text-right space-y-1">
                <div className="text-sm text-[#2E3830]">
                  Scheduled:{' '}
                  <strong className={`font-mono-num ${leg.hasLastMinuteChange ? 'line-through text-[#6E6B62]' : 'text-[#0E2D1F]'}`}>
                    {formatTimeOnly(leg.originLocalDeparture)} → {formatTimeOnly(leg.destinationLocalArrival)}
                  </strong>
                </div>
                {leg.hasLastMinuteChange && leg.originLocalCurrentDeparture && leg.destinationLocalCurrentArrival && (
                  <div className="font-mono-num text-sm font-bold text-rose-900 bg-amber-100 border border-amber-300 px-3 py-1 rounded-lg inline-block">
                    Updated: {formatTimeOnly(leg.originLocalCurrentDeparture)} →{' '}
                    {formatTimeOnly(leg.destinationLocalCurrentArrival)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {r.payments.length > 0 && (
          <div className="rounded-xl bg-[#FAF7F0]/90 border border-[#E4DCC6] px-4 py-3 text-xs sm:text-sm space-y-2">
            <div className="font-bold text-[#0E2D1F] text-xs uppercase tracking-wider">Payment Transactions</div>
            {r.payments.map((p) => (
              <div key={p.paymentId} className="flex flex-wrap items-center justify-between gap-2 font-mono-num text-[#2E3830]">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span>{p.paymentType} &bull; {p.cardBrand || 'Card'} •••• {p.cardLast4} &bull;</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                      p.status === 'Failed'
                        ? 'bg-rose-50 text-rose-900 border border-rose-200'
                        : 'bg-emerald-50 text-emerald-900 border border-emerald-200'
                    }`}
                  >
                    {p.status}
                  </span>
                  {p.failureReason && <span className="text-rose-800 font-sans text-xs">({p.failureReason})</span>}
                </span>
                <strong className="text-[#0E2D1F]">{formatCurrency(p.amount)}</strong>
              </div>
            ))}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-sm text-[#4C534B]">
            Passengers: {r.passengers.map((p) => `${p.quantity}x ${p.name}`).join(', ')}
          </div>

          <div className="flex flex-wrap gap-2.5">
            {r.status === 'Blocked' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setPayError(null);
                    setPayTarget(r);
                  }}
                  className="px-5 py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold inline-flex items-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  Pay Now
                </button>
                <button
                  type="button"
                  onClick={() => openCancelModal(r)}
                  className="px-4 py-2.5 min-h-[42px] rounded-full border border-rose-300 text-rose-800 text-sm font-bold hover:bg-rose-50 transition-colors"
                >
                  Cancel Hold
                </button>
              </>
            )}
            {r.status === 'Confirmed' && (
              <>
                {r.ticketNumber && (
                  <button
                    type="button"
                    onClick={() => setETicketTarget(r)}
                    className="px-5 py-2.5 min-h-[42px] rounded-full jetly-gold-btn text-sm font-bold inline-flex items-center gap-2"
                  >
                    <Ticket className="w-4 h-4" />
                    View E-Ticket
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => openRescheduleModal(r)}
                  className="px-5 py-2.5 min-h-[42px] rounded-full jetly-green-btn text-sm font-bold inline-flex items-center gap-2"
                >
                  <RefreshCw className="w-4 h-4" />
                  Reschedule
                </button>
                <button
                  type="button"
                  onClick={() => openCancelModal(r)}
                  className="px-4 py-2.5 min-h-[42px] rounded-full border border-rose-300 text-rose-800 text-sm font-bold hover:bg-rose-50 transition-colors"
                >
                  Cancel Ticket
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">Manage Trips</p>
          <h1 className="font-display text-3xl sm:text-[2.35rem] font-extrabold text-[#0E2D1F]">My Bookings and Ticket Status</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <AccountSidebar />

          <div className="flex-1 space-y-6">
            <div className="jetly-card rounded-2xl p-5 sm:p-6 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">
                    Check Ticket Status by Hold or Confirmation Number
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <input
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value)}
                      placeholder="e.g. CNF-JT88421 or BLK-JT90154"
                      className="font-mono-num flex-1 px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] text-[15px]"
                    />
                    <button
                      type="button"
                      onClick={() => handleLookupCode(lookupCode)}
                      className="px-6 py-2.5 min-h-[44px] rounded-full jetly-gold-btn text-sm font-bold inline-flex items-center justify-center gap-2"
                    >
                      <Search className="w-4 h-4" />
                      Check Status
                    </button>
                  </div>
                </div>
              </div>
              {lookedUp && (
                <div className="pt-3 border-t border-[#EFE8D8]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#745815]">Lookup Result</span>
                    <button
                      type="button"
                      onClick={() => setLookedUp(null)}
                      className="text-sm font-semibold text-[#4C534B] hover:underline"
                    >
                      Clear
                    </button>
                  </div>
                  {renderReservationCard(lookedUp)}
                </div>
              )}
            </div>

            {bannerMsg && (
              <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-5 py-4 text-sm font-semibold text-emerald-900 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                {bannerMsg}
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 text-sm font-medium text-rose-900">
                {error}
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-[#E4DCC6] pb-3">
              {[
                { key: '', label: 'All Bookings' },
                { key: 'Confirmed', label: 'Confirmed' },
                { key: 'Blocked', label: 'Held (Unpaid)' },
                { key: 'Expired', label: 'Expired' },
                { key: 'Cancelled', label: 'Cancelled' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-4 py-2 min-h-[40px] rounded-full text-sm font-bold transition-colors ${
                    statusFilter === t.key
                      ? 'bg-[#0E2D1F] text-[#FAF7F0]'
                      : 'bg-white border border-[#D8CEB4] text-[#2E3830] hover:bg-[#EFE9DA]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="space-y-4">
                <Skeleton className="h-44 w-full rounded-2xl bg-[#E6DEC8]/60" />
                <Skeleton className="h-44 w-full rounded-2xl bg-[#E6DEC8]/60" />
              </div>
            ) : reservations.length === 0 ? (
              <div className="jetly-card rounded-2xl p-8 text-center text-sm text-[#5C5B52]">
                No reservations found in this category.
              </div>
            ) : (
              <div className="space-y-4">{reservations.map(renderReservationCard)}</div>
            )}
          </div>
        </div>
      </div>

      <Dialog open={Boolean(payTarget)} onOpenChange={(open) => !open && setPayTarget(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Pay and Issue E-Ticket
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Hold <strong className="font-mono-num text-[#103222]">{payTarget?.blockingNumber}</strong> &bull; Total{' '}
              <strong className="font-mono-num text-[#9A7B2C]">{payTarget ? formatCurrency(payTarget.totalAmount) : ''}</strong>
            </DialogDescription>
          </DialogHeader>

          {payTarget && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-3 text-xs">
                <span className="font-semibold text-[#103222]">Hold Deadline</span>
                <HoldCountdown
                  expiresAtUtc={payTarget.holdExpiresAtUtc}
                  confirmByDate={payTarget.confirmByDate}
                />
              </div>

              <PaymentCardForm
                amount={payTarget.totalAmount}
                busy={payBusy}
                serverError={payError}
                defaultCardholderName={user ? `${user.firstName} ${user.lastName}` : ''}
                onSubmit={handlePayHoldSubmit}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(cancelPreview)} onOpenChange={(open) => !open && setCancelPreview(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Cancel Reservation
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Review refund rules and SkyMiles adjustment before finalizing cancellation.
            </DialogDescription>
          </DialogHeader>

          {cancelPreview && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-4 text-sm space-y-1.5">
                <div>
                  Reference:{' '}
                  <strong className="font-mono-num text-[#103222]">
                    {cancelPreview.reservation.confirmationNumber || cancelPreview.reservation.blockingNumber}
                  </strong>
                </div>
                {cancelPreview.reservation.status === 'Confirmed' ? (
                  <>
                    <div>
                      Days before departure:{' '}
                      <span className="font-mono-num font-semibold">{cancelPreview.daysBeforeDeparture} days</span>
                    </div>
                    <div className="text-emerald-800 font-bold font-mono-num">
                      Refund Percentage: {cancelPreview.refundPercent}% ({formatCurrency(cancelPreview.refundAmount)})
                    </div>
                    <div className="text-amber-800 font-medium font-mono-num">
                      SkyMiles to be deducted: {cancelPreview.skyMilesToDeduct} miles
                    </div>
                  </>
                ) : (
                  <div>This is an unpaid hold. Cancelling releases the held seats with no charge or refund.</div>
                )}
              </div>
              {cancelPreview.reservation.status === 'Confirmed' && (
                <CancellationPolicyTable policies={cancelPreview.cancellationPolicies} />
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => setCancelPreview(null)}
              className="px-4 py-2 rounded-full border border-[#DED4BA] text-xs font-bold text-[#103222]"
            >
              Keep Ticket
            </button>
            <button
              type="button"
              onClick={handleConfirmCancel}
              className="px-5 py-2 rounded-full bg-rose-700 text-white text-xs font-bold hover:bg-rose-800 transition"
            >
              Confirm Cancellation
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(rescheduleTarget)} onOpenChange={(open) => !open && setRescheduleTarget(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Reschedule Ticket ({rescheduleTarget?.confirmationNumber})
            </DialogTitle>
            <DialogDescription className="text-xs text-[#5C5B52]">
              Select new travel dates to inspect available flights and fare differences.
            </DialogDescription>
          </DialogHeader>

          {rescheduleTarget && (
            <div className="space-y-4">
              {reschedError && (
                <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-medium text-rose-900">
                  {reschedError}
                </div>
              )}

              <div className="grid sm:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">New Onward Date</label>
                  <input
                    type="date"
                    min={new Date().toISOString().split('T')[0]}
                    value={newDepartureDate}
                    onChange={(e) => setNewDepartureDate(e.target.value)}
                    className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                  />
                </div>
                {rescheduleTarget.tripType === 'RoundTrip' && (
                  <div>
                    <label className="block text-xs font-semibold text-[#3C463E] mb-1">New Return Date</label>
                    <input
                      type="date"
                      min={newDepartureDate}
                      value={newReturnDate}
                      onChange={(e) => setNewReturnDate(e.target.value)}
                      className="font-mono-num w-full px-3 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    />
                  </div>
                )}
                <div>
                  <button
                    type="button"
                    onClick={searchRescheduleFlights}
                    className="w-full py-2.5 rounded-full jetly-green-btn text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Calendar className="w-3.5 h-3.5" />
                    Find Available Flights
                  </button>
                </div>
              </div>

              {onwardSearchOptions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A7B2C]">Select New Onward Flight</h4>
                  {onwardSearchOptions.map((opt) => (
                    <label
                      key={opt.itineraryKey}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs ${
                        chosenNewOnward?.itineraryKey === opt.itineraryKey
                          ? 'border-[#103222] bg-[#FBF6E8]'
                          : 'border-[#E6DEC8]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="reschedOnward"
                          checked={chosenNewOnward?.itineraryKey === opt.itineraryKey}
                          onChange={() => setChosenNewOnward(opt)}
                        />
                        <div>
                          <strong className="font-mono-num text-[#103222]">
                            {opt.legs.map((l) => l.flightNumber).join(' + ')}
                          </strong>{' '}
                          &bull; <span className="font-mono-num">{formatDateOnly(opt.legs[0].flightDate)}</span> &bull;{' '}
                          <span className="font-mono-num">
                            {formatTimeOnly(opt.legs[0].originLocalDeparture)} ({formatDuration(opt.totalDurationMinutes)})
                          </span>
                        </div>
                      </div>
                      <strong className="font-mono-num text-[#9A7B2C]">{formatCurrency(opt.totalFare)}</strong>
                    </label>
                  ))}
                </div>
              )}

              {rescheduleTarget.tripType === 'RoundTrip' && returnSearchOptions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#9A7B2C]">Select New Return Flight</h4>
                  {returnSearchOptions.map((opt) => (
                    <label
                      key={opt.itineraryKey}
                      className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs ${
                        chosenNewReturn?.itineraryKey === opt.itineraryKey
                          ? 'border-[#103222] bg-[#FBF6E8]'
                          : 'border-[#E6DEC8]'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="reschedReturn"
                          checked={chosenNewReturn?.itineraryKey === opt.itineraryKey}
                          onChange={() => setChosenNewReturn(opt)}
                        />
                        <div>
                          <strong className="font-mono-num text-[#103222]">
                            {opt.legs.map((l) => l.flightNumber).join(' + ')}
                          </strong>{' '}
                          &bull; <span className="font-mono-num">{formatDateOnly(opt.legs[0].flightDate)}</span> &bull;{' '}
                          <span className="font-mono-num">
                            {formatTimeOnly(opt.legs[0].originLocalDeparture)} ({formatDuration(opt.totalDurationMinutes)})
                          </span>
                        </div>
                      </div>
                      <strong className="font-mono-num text-[#9A7B2C]">{formatCurrency(opt.totalFare)}</strong>
                    </label>
                  ))}
                </div>
              )}

              {chosenNewOnward && (rescheduleTarget.tripType === 'OneWay' || chosenNewReturn) && (
                <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-4 space-y-3">
                  <div className="flex justify-between text-xs text-[#5C5B52]">
                    <span>Current Paid Total:</span>
                    <strong className="font-mono-num text-[#103222]">{formatCurrency(rescheduleTarget.totalAmount)}</strong>
                  </div>
                  <div className="flex justify-between text-xs text-[#5C5B52]">
                    <span>New Fare + Tax ({taxRatePercent}%) + Change Fee ({formatCurrency(rescheduleFee)}):</span>
                    <strong className="font-mono-num text-[#103222]">{formatCurrency(computedRescheduleGrandTotal)}</strong>
                  </div>
                  <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#E6DEC8]">
                    <span>{computedRescheduleDiff > 0 ? 'Additional Amount Due:' : 'Fare Difference / Refund:'}</span>
                    <span className={`font-mono-num ${computedRescheduleDiff > 0 ? 'text-[#9A7B2C]' : 'text-emerald-800'}`}>
                      {computedRescheduleDiff > 0
                        ? formatCurrency(computedRescheduleDiff)
                        : computedRescheduleDiff < 0
                        ? `Refund ${formatCurrency(Math.abs(computedRescheduleDiff))}`
                        : '$0.00'}
                    </span>
                  </div>

                  {computedRescheduleDiff > 0 && (
                    <div className="pt-2 border-t border-[#E6DEC8]">
                      <PaymentCardForm
                        amount={computedRescheduleDiff}
                        busy={reschedBusy}
                        submitLabel={`Pay ${formatCurrency(computedRescheduleDiff)} and Reschedule`}
                        defaultCardholderName={user ? `${user.firstName} ${user.lastName}` : ''}
                        onSubmit={(payment, key) => submitReschedule(payment, key)}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => setRescheduleTarget(null)}
              className="px-4 py-2 rounded-full border border-[#DED4BA] text-xs font-bold text-[#103222]"
            >
              Cancel
            </button>
            {!(chosenNewOnward && (rescheduleTarget?.tripType === 'OneWay' || chosenNewReturn) && computedRescheduleDiff > 0) && (
              <button
                type="button"
                disabled={reschedBusy || !chosenNewOnward || (rescheduleTarget?.tripType === 'RoundTrip' && !chosenNewReturn)}
                onClick={() => submitReschedule()}
                className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold"
              >
                {reschedBusy ? 'Processing...' : 'Confirm Reschedule'}
              </button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ETicketModal reservation={eTicketTarget} onClose={() => setETicketTarget(null)} />
    </div>
  );
};
