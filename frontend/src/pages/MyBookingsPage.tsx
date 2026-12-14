import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Calendar, CheckCircle2, CreditCard, RefreshCw, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AccountSidebar } from '../components/AccountSidebar';
import { CancellationPolicyTable } from '../components/CancellationPolicyTable';
import { DelayAlertBanner } from '../components/DelayAlertBanner';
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
  ReservationDetail,
} from '../types';
import { formatCurrency, formatDateOnly, formatDateTime, formatDuration, formatTimeOnly } from '../utils/formatters';

export const MyBookingsPage: React.FC = () => {
  const { refreshUser } = useAuth();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [reservations, setReservations] = useState<ReservationDetail[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [lookupCode, setLookupCode] = useState(() => searchParams.get('code') || '');
  const [lookedUp, setLookedUp] = useState<ReservationDetail | null>(null);

  const [loading, setLoading] = useState(false);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [confirmTarget, setConfirmTarget] = useState<ReservationDetail | null>(null);
  const [confirmCard, setConfirmCard] = useState('');

  const [cancelPreview, setCancelPreview] = useState<CancelPreview | null>(null);

  const [rescheduleTarget, setRescheduleTarget] = useState<ReservationDetail | null>(null);
  const [newDepartureDate, setNewDepartureDate] = useState('');
  const [newReturnDate, setNewReturnDate] = useState('');
  const [onwardSearchOptions, setOnwardSearchOptions] = useState<ItineraryOption[]>([]);
  const [returnSearchOptions, setReturnSearchOptions] = useState<ItineraryOption[]>([]);
  const [chosenNewOnward, setChosenNewOnward] = useState<ItineraryOption | null>(null);
  const [chosenNewReturn, setChosenNewReturn] = useState<ItineraryOption | null>(null);
  const [rescheduleCard, setRescheduleCard] = useState('');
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

  const handleConfirmSubmit = async () => {
    if (!confirmTarget?.blockingNumber) return;
    setError(null);
    try {
      const updated = await reservationApi.confirmTicket(confirmTarget.blockingNumber, confirmCard);
      setConfirmTarget(null);
      setConfirmCard('');
      const msg = `Ticket confirmed! Confirmation Number: ${updated.confirmationNumber}. Added ${updated.skyMilesChanged || 0} SkyMiles.`;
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
    const firstOnward = r.legs.find((l) => l.direction === 'Onward');
    const firstReturn = r.legs.find((l) => l.direction === 'Return');
    setNewDepartureDate(firstOnward?.flightDate || '');
    setNewReturnDate(firstReturn?.flightDate || '');
  };

  const searchRescheduleFlights = async () => {
    if (!rescheduleTarget) return;
    setError(null);
    try {
      const refData = await flightApi.getReferenceData();
      const onwardLegs = rescheduleTarget.legs.filter((l) => l.direction === 'Onward');
      const firstLeg = onwardLegs[0];
      const lastLeg = onwardLegs[onwardLegs.length - 1];
      const originCityName = firstLeg.originCity.split(' (')[0];
      const destCityName = lastLeg.destinationCity.split(' (')[0];
      const originMatch = cities.find((c) => c.cityName === originCityName);
      const destMatch = cities.find((c) => c.cityName === destCityName);
      if (!originMatch || !destMatch) {
        setError('Unable to match origin/destination cities for rescheduling.');
        return;
      }

      const cabinId =
        refData.cabinClasses.find((c) => c.code === firstLeg.cabinClassCode)?.cabinClassId ||
        refData.cabinClasses[0].cabinClassId;
      const smokingId =
        refData.smokingOptions.find((s) => s.code === firstLeg.smokingOptionCode)?.smokingOptionId ||
        refData.smokingOptions[0].smokingOptionId;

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
      setError(msg);
      toast.error(msg);
    }
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget?.confirmationNumber || !chosenNewOnward) return;
    if (rescheduleTarget.tripType === 'RoundTrip' && !chosenNewReturn) return;
    setError(null);
    try {
      const updated = await reservationApi.rescheduleTicket({
        confirmationNumber: rescheduleTarget.confirmationNumber,
        newOnwardInventoryIds: chosenNewOnward.legs.map((l) => l.inventoryId),
        newReturnInventoryIds: chosenNewReturn ? chosenNewReturn.legs.map((l) => l.inventoryId) : [],
        cardNumber: rescheduleCard || undefined,
      });
      setRescheduleTarget(null);
      const diff = updated.priceDifferencePaidOrRefunded || 0;
      const diffMsg =
        diff > 0
          ? ` Charged ${formatCurrency(diff)} fare difference.`
          : diff < 0
          ? ` Refunded ${formatCurrency(Math.abs(diff))} fare difference.`
          : '';
      const msg = `Rescheduled successfully! New Confirmation: ${updated.confirmationNumber}.${diffMsg}`;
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

  const renderReservationCard = (r: ReservationDetail) => {
    const delayedLeg = r.legs.find((l) => l.hasLastMinuteChange || l.flightStatus === 'Delayed');
    return (
      <div key={r.reservationId} className="jetly-card rounded-2xl p-5 sm:p-6 space-y-4">
        {r.hasAnyLastMinuteChange && (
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

        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EFE8D8] pb-3">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {r.confirmationNumber && (
                <span className="font-mono-num text-sm font-bold text-[#103222]">
                  Confirmation: {r.confirmationNumber}
                </span>
              )}
              {r.blockingNumber && (
                <span className="font-mono-num text-sm font-bold text-[#9A7B2C]">
                  Blocking: {r.blockingNumber}
                </span>
              )}
              {r.cancellationNumber && (
                <span className="font-mono-num text-sm font-bold text-rose-800">
                  Cancellation: {r.cancellationNumber}
                </span>
              )}
              <StatusBadge status={r.status} />
            </div>
            <p className="text-xs text-[#5C5B52]">
              {r.tripType} &bull; Booked <span className="font-mono-num">{formatDateTime(r.bookingDate)}</span>
              {r.status === 'Blocked' && r.confirmByDate && (
                <span className="ml-2 font-bold text-[#7F631F] font-mono-num">
                  &bull; Confirm before {formatDateOnly(r.confirmByDate)}
                </span>
              )}
            </p>
          </div>

          <div className="text-right">
            <span className="text-xs text-[#6D6A61]">Total Amount</span>
            <div className="font-mono-num text-lg font-bold text-[#103222]">{formatCurrency(r.totalAmount)}</div>
            {r.refundAmount !== null && r.refundAmount !== undefined && (
              <div className="font-mono-num text-xs font-semibold text-emerald-800">
                Refunded: {formatCurrency(r.refundAmount)}
              </div>
            )}
          </div>
        </div>

        <div className="space-y-2.5">
          {r.legs.map((leg) => (
            <div
              key={leg.legId}
              className={`rounded-xl p-3.5 border ${
                leg.hasLastMinuteChange ? 'bg-amber-50/75 border-amber-300' : 'bg-[#FAF7F0] border-[#E6DEC8]'
              } flex flex-wrap items-center justify-between gap-3 text-xs`}
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 font-bold text-[#103222]">
                  <span className="px-2 py-0.5 rounded bg-[#103222] text-[#FAF7F0] text-[10px] uppercase tracking-wider">
                    {leg.direction}
                  </span>
                  <span className="font-mono-num">{leg.flightNumber}</span>
                  <span>
                    {leg.originCity} &rarr; {leg.destinationCity}
                  </span>
                  <StatusBadge status={leg.flightStatus} />
                </div>
                <div className="mt-1 text-[#595D56]">
                  Date: <span className="font-mono-num">{formatDateOnly(leg.flightDate)}</span> &bull; {leg.cabinClassName} ({leg.smokingOptionName})
                </div>
              </div>

              <div className="sm:text-right space-y-1">
                <div>
                  Scheduled:{' '}
                  <strong className={`font-mono-num ${leg.hasLastMinuteChange ? 'line-through text-[#8D897E]' : ''}`}>
                    {formatTimeOnly(leg.originLocalDeparture)} &rarr; {formatTimeOnly(leg.destinationLocalArrival)}
                  </strong>
                </div>
                {leg.hasLastMinuteChange && leg.originLocalCurrentDeparture && leg.destinationLocalCurrentArrival && (
                  <div className="font-mono-num font-bold text-rose-900 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded inline-block">
                    Updated: {formatTimeOnly(leg.originLocalCurrentDeparture)} &rarr;{' '}
                    {formatTimeOnly(leg.destinationLocalCurrentArrival)}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="text-xs text-[#5C5B52]">
            Passengers: {r.passengers.map((p) => `${p.quantity}x ${p.name}`).join(', ')}
          </div>

          <div className="flex flex-wrap gap-2">
            {r.status === 'Blocked' && (
              <>
                <button
                  type="button"
                  onClick={() => setConfirmTarget(r)}
                  className="px-4 py-2 rounded-full jetly-gold-btn text-xs font-bold"
                >
                  Confirm &amp; Pay
                </button>
                <button
                  type="button"
                  onClick={() => openCancelModal(r)}
                  className="px-4 py-2 rounded-full border border-rose-300 text-rose-800 text-xs font-bold hover:bg-rose-50 transition"
                >
                  Cancel Hold
                </button>
              </>
            )}
            {r.status === 'Confirmed' && (
              <>
                <button
                  type="button"
                  onClick={() => openRescheduleModal(r)}
                  className="px-4 py-2 rounded-full jetly-green-btn text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reschedule
                </button>
                <button
                  type="button"
                  onClick={() => openCancelModal(r)}
                  className="px-4 py-2 rounded-full border border-rose-300 text-rose-800 text-xs font-bold hover:bg-rose-50 transition"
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
          <p className="text-xs font-bold uppercase tracking-widest text-[#9A7B2C]">Manage Trips</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#103222]">My Bookings &amp; Ticket Status</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <AccountSidebar />

          <div className="flex-1 space-y-6">
            <div className="jetly-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-semibold text-[#3C463E] mb-1">
                    Check Ticket Status by Blocking or Confirmation Number
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value)}
                      placeholder="e.g. CNF-JT88421 or BLK-JT90154"
                      className="font-mono-num flex-1 px-4 py-2 rounded-xl border border-[#DED4BA] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleLookupCode(lookupCode)}
                      className="px-5 py-2.5 rounded-full jetly-gold-btn text-xs font-bold inline-flex items-center justify-center gap-1.5"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Check Status
                    </button>
                  </div>
                </div>
              </div>
              {lookedUp && (
                <div className="pt-3 border-t border-[#EFE8D8]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#9A7B2C]">Lookup Result</span>
                    <button
                      type="button"
                      onClick={() => setLookedUp(null)}
                      className="text-xs text-[#5C5B52] hover:underline"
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

            <div className="flex flex-wrap gap-2 border-b border-[#E6DEC8] pb-2">
              {[
                { key: '', label: 'All Bookings' },
                { key: 'Confirmed', label: 'Confirmed' },
                { key: 'Blocked', label: 'Reserved (On Hold)' },
                { key: 'Cancelled', label: 'Cancelled' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setStatusFilter(t.key)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition ${
                    statusFilter === t.key
                      ? 'bg-[#103222] text-[#FAF7F0]'
                      : 'bg-white border border-[#DED4BA] text-[#3B433C] hover:bg-[#F0EAD9]'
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

      <Dialog open={Boolean(confirmTarget)} onOpenChange={(open) => !open && setConfirmTarget(null)}>
        <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
              Confirm Blocked Ticket
            </DialogTitle>
            <DialogDescription className="text-sm text-[#5C5B52]">
              Confirming blocking <strong className="font-mono-num text-[#103222]">{confirmTarget?.blockingNumber}</strong> will charge{' '}
              <strong className="font-mono-num text-[#103222]">{confirmTarget ? formatCurrency(confirmTarget.totalAmount) : ''}</strong> to your credit card and award SkyMiles.
            </DialogDescription>
          </DialogHeader>
          <div>
            <label className="block text-xs font-semibold text-[#3C463E] mb-1">
              <CreditCard className="w-3.5 h-3.5 inline mr-1 text-[#9A7B2C]" />
              Card Number (optional — defaults to Preferred Card)
            </label>
            <input
              type="text"
              value={confirmCard}
              onChange={(e) => setConfirmCard(e.target.value)}
              placeholder="Leave blank to use saved card"
              className="font-mono-num w-full px-3.5 py-2.5 rounded-xl border border-[#DED4BA] text-sm"
            />
          </div>
          <DialogFooter className="gap-2">
            <button
              type="button"
              onClick={() => setConfirmTarget(null)}
              className="px-4 py-2 rounded-full border border-[#DED4BA] text-xs font-bold text-[#103222]"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleConfirmSubmit}
              className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold"
            >
              Confirm &amp; Pay
            </button>
          </DialogFooter>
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
                  <div>This is a free Blocked hold. Cancelling releases the held seats with no charge or refund.</div>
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
                  <div className="flex justify-between text-sm">
                    <span>Current Paid Total:</span>
                    <strong className="font-mono-num">{formatCurrency(rescheduleTarget.totalAmount)}</strong>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>New Itinerary Base Total:</span>
                    <strong className="font-mono-num">
                      {formatCurrency(
                        (chosenNewOnward.totalFare + (chosenNewReturn?.totalFare || 0)) *
                          (1 - (rescheduleTarget.promotionDiscountPercent || 0) / 100)
                      )}
                    </strong>
                  </div>
                  <input
                    type="text"
                    value={rescheduleCard}
                    onChange={(e) => setRescheduleCard(e.target.value)}
                    placeholder="Optional card number for difference (defaults to Preferred Card)"
                    className="font-mono-num w-full px-3.5 py-2 rounded-xl border border-[#DED4BA] bg-white text-sm"
                  />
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
            <button
              type="button"
              disabled={!chosenNewOnward || (rescheduleTarget?.tripType === 'RoundTrip' && !chosenNewReturn)}
              onClick={handleConfirmReschedule}
              className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold"
            >
              Confirm Reschedule
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};
