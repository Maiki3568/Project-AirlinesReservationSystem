import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Calendar, CheckCircle2, CreditCard, RefreshCw, Search, XCircle } from 'lucide-react';
import { AccountSidebar } from '../components/AccountSidebar';
import { CancellationPolicyTable } from '../components/CancellationPolicyTable';
import { StatusBadge } from '../components/StatusBadge';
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
      setError((err as Error).message);
    }
  };

  const handleConfirmSubmit = async () => {
    if (!confirmTarget?.blockingNumber) return;
    setError(null);
    try {
      const updated = await reservationApi.confirmTicket(confirmTarget.blockingNumber, confirmCard);
      setConfirmTarget(null);
      setConfirmCard('');
      setBannerMsg(
        `Ticket confirmed! Confirmation Number: ${updated.confirmationNumber}. Added ${updated.skyMilesChanged || 0} SkyMiles.`
      );
      await loadBookings();
      await refreshUser();
    } catch (err) {
      setError((err as Error).message);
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
      setError((err as Error).message);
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
      setBannerMsg(
        `Reservation cancelled. Cancellation Number: ${res.cancellationNumber}.${
          res.refundAmount && res.refundAmount > 0 ? ` Refunded ${formatCurrency(res.refundAmount)}.` : ''
        }`
      );
      await loadBookings();
      await refreshUser();
    } catch (err) {
      setError((err as Error).message);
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
        setError('Rescheduling to the selected date(s) is not possible because no available seats were found.');
      }
    } catch (err) {
      setError((err as Error).message);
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
      setBannerMsg(`Rescheduled successfully! New Confirmation Number: ${updated.confirmationNumber}.${diffMsg}`);
      await loadBookings();
      await refreshUser();
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const renderReservationCard = (r: ReservationDetail) => (
    <div key={r.reservationId} className="jetly-card rounded-2xl p-6 space-y-4">
      {r.hasAnyLastMinuteChange && (
        <div className="rounded-xl bg-amber-50 border-2 border-amber-400 px-4 py-3 flex items-start gap-2.5 text-xs text-amber-950">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <strong>Last-Minute Schedule Change Highlight (SRS 3.9):</strong> One or more flight legs have updated
            departure/arrival timings or status. Check highlighted times below.
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#efe8d8] pb-3">
        <div className="space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            {r.confirmationNumber && (
              <span className="text-sm font-bold text-[#123524]">Confirmation: {r.confirmationNumber}</span>
            )}
            {r.blockingNumber && (
              <span className="text-sm font-bold text-[#9c7e32]">Blocking: {r.blockingNumber}</span>
            )}
            {r.cancellationNumber && (
              <span className="text-sm font-bold text-rose-700">Cancellation: {r.cancellationNumber}</span>
            )}
            <StatusBadge status={r.status} />
          </div>
          <p className="text-xs text-[#646159]">
            {r.tripType} &bull; Booked {formatDateTime(r.bookingDate)}
            {r.status === 'Blocked' && r.confirmByDate && (
              <span className="ml-2 font-bold text-amber-800">
                &bull; Confirm before {formatDateOnly(r.confirmByDate)}
              </span>
            )}
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs text-[#6d6a61]">Total Amount</span>
          <div className="text-lg font-bold text-[#123524]">{formatCurrency(r.totalAmount)}</div>
          {r.refundAmount !== null && r.refundAmount !== undefined && (
            <div className="text-xs font-semibold text-emerald-700">Refunded: {formatCurrency(r.refundAmount)}</div>
          )}
        </div>
      </div>

      <div className="space-y-2.5">
        {r.legs.map((leg) => (
          <div
            key={leg.legId}
            className={`rounded-xl p-3.5 border ${
              leg.hasLastMinuteChange ? 'bg-amber-50/70 border-amber-300' : 'bg-[#faf8f3] border-[#ece5d5]'
            } flex flex-wrap items-center justify-between gap-3 text-xs`}
          >
            <div>
              <div className="flex items-center gap-2 font-bold text-[#123524]">
                <span className="px-2 py-0.5 rounded bg-[#123524] text-white text-[10px]">{leg.direction}</span>
                <span>{leg.flightNumber}</span>
                <span>
                  {leg.originCity} &rarr; {leg.destinationCity}
                </span>
                <StatusBadge status={leg.flightStatus} />
              </div>
              <div className="mt-1 text-[#595d56]">
                Date: {formatDateOnly(leg.flightDate)} &bull; {leg.cabinClassName} ({leg.smokingOptionName})
              </div>
            </div>

            <div className="text-right space-y-0.5">
              <div>
                Scheduled: <strong>{formatTimeOnly(leg.originLocalDeparture)}</strong> &rarr;{' '}
                <strong>{formatTimeOnly(leg.destinationLocalArrival)}</strong>
              </div>
              {leg.hasLastMinuteChange && leg.originLocalCurrentDeparture && leg.destinationLocalCurrentArrival && (
                <div className="font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded inline-block">
                  Updated: {formatTimeOnly(leg.originLocalCurrentDeparture)} &rarr;{' '}
                  {formatTimeOnly(leg.destinationLocalCurrentArrival)}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <div className="text-xs text-[#5d6058]">
          Passengers:{' '}
          {r.passengers.map((p) => `${p.quantity}x ${p.name}`).join(', ')}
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
                className="px-4 py-2 rounded-full border border-rose-300 text-rose-700 text-xs font-bold hover:bg-rose-50"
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
                className="px-4 py-2 rounded-full border border-rose-300 text-rose-700 text-xs font-bold hover:bg-rose-50"
              >
                Cancel Ticket
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-[calc(100vh-180px)]">
      <section className="jetly-poster-band">
        <div className="jetly-page-container">
          <p className="text-xs font-bold uppercase tracking-widest text-[#9c7e32]">Manage Trips</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123524]">My Bookings &amp; Ticket Status</h1>
        </div>
      </section>

      <div className="jetly-page-container py-6">
        <div className="flex flex-col lg:flex-row gap-6">
          <AccountSidebar />

          <div className="flex-1 space-y-6">
            <div className="jetly-card rounded-2xl p-5 space-y-3">
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex-1 min-w-[220px]">
                  <label className="block text-xs font-semibold text-[#3f4941] mb-1">
                    Check Ticket Status by Blocking / Confirmation Number (SRS 3.9)
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={lookupCode}
                      onChange={(e) => setLookupCode(e.target.value)}
                      placeholder="e.g. CNF-JT88421 or BLK-JT90154"
                      className="flex-1 px-4 py-2 rounded-xl border border-[#ded5c1] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => handleLookupCode(lookupCode)}
                      className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold inline-flex items-center gap-1.5"
                    >
                      <Search className="w-3.5 h-3.5" />
                      Check Status
                    </button>
                  </div>
                </div>
              </div>
              {lookedUp && (
                <div className="pt-3 border-t border-[#efe8d8]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#9c7e32]">Lookup Result</span>
                    <button
                      type="button"
                      onClick={() => setLookedUp(null)}
                      className="text-xs text-[#6e6b62] hover:underline"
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
                <CheckCircle2 className="w-5 h-5" />
                {bannerMsg}
              </div>
            )}
            {error && (
              <div className="rounded-2xl bg-rose-50 border border-rose-200 px-5 py-4 text-sm font-medium text-rose-800">
                {error}
              </div>
            )}

            <div className="flex flex-wrap gap-2 border-b border-[#e5dcc9] pb-2">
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
                      ? 'bg-[#123524] text-white'
                      : 'bg-white border border-[#ded5c1] text-[#3b433c] hover:bg-[#f4efe4]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="jetly-card rounded-2xl p-8 text-center text-sm text-[#646159]">Loading bookings...</div>
            ) : reservations.length === 0 ? (
              <div className="jetly-card rounded-2xl p-8 text-center text-sm text-[#646159]">
                No reservations found in this category.
              </div>
            ) : (
              <div className="space-y-4">{reservations.map(renderReservationCard)}</div>
            )}
          </div>
        </div>
      </div>

      {confirmTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="font-display text-2xl font-bold text-[#123524]">Confirm Blocked Ticket</h3>
            <p className="text-sm text-[#575b54]">
              Confirming blocking <strong>{confirmTarget.blockingNumber}</strong> will charge{' '}
              <strong>{formatCurrency(confirmTarget.totalAmount)}</strong> to your credit card and award SkyMiles.
            </p>
            <div>
              <label className="block text-xs font-semibold text-[#3f4941] mb-1">
                <CreditCard className="w-3.5 h-3.5 inline mr-1 text-[#9c7e32]" />
                Card Number (optional — defaults to Preferred Card)
              </label>
              <input
                type="text"
                value={confirmCard}
                onChange={(e) => setConfirmCard(e.target.value)}
                placeholder="Leave blank to use saved card"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#ded5c1] text-sm"
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmTarget(null)}
                className="px-4 py-2 rounded-full border border-[#ded5c1] text-xs font-bold"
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
            </div>
          </div>
        </div>
      )}

      {cancelPreview && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-2xl font-bold text-[#123524]">Cancel Reservation</h3>
              <button type="button" onClick={() => setCancelPreview(null)}>
                <XCircle className="w-5 h-5 text-[#757268]" />
              </button>
            </div>
            <div className="rounded-xl bg-[#faf8f3] border border-[#e5dcc9] p-4 text-sm space-y-1.5">
              <div>
                Reference:{' '}
                <strong>
                  {cancelPreview.reservation.confirmationNumber || cancelPreview.reservation.blockingNumber}
                </strong>
              </div>
              {cancelPreview.reservation.status === 'Confirmed' ? (
                <>
                  <div>Days before departure: {cancelPreview.daysBeforeDeparture} days</div>
                  <div className="text-emerald-800 font-bold">
                    Refund Percentage: {cancelPreview.refundPercent}% ({formatCurrency(cancelPreview.refundAmount)})
                  </div>
                  <div className="text-amber-800 font-medium">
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
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelPreview(null)}
                className="px-4 py-2 rounded-full border border-[#ded5c1] text-xs font-bold"
              >
                Keep Ticket
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="px-5 py-2 rounded-full bg-rose-700 text-white text-xs font-bold hover:bg-rose-800"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}

      {rescheduleTarget && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-3xl w-full p-6 space-y-5 shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-[#efe8d8] pb-3">
              <div>
                <h3 className="font-display text-2xl font-bold text-[#123524]">
                  Reschedule Ticket ({rescheduleTarget.confirmationNumber})
                </h3>
                <p className="text-xs text-[#646159]">
                  Select new flight date(s) to check available flights and price difference (SRS 3.6).
                </p>
              </div>
              <button type="button" onClick={() => setRescheduleTarget(null)}>
                <XCircle className="w-5 h-5 text-[#757268]" />
              </button>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 items-end">
              <div>
                <label className="block text-xs font-semibold text-[#3f4941] mb-1">New Onward Date</label>
                <input
                  type="date"
                  min={new Date().toISOString().split('T')[0]}
                  value={newDepartureDate}
                  onChange={(e) => setNewDepartureDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
                />
              </div>
              {rescheduleTarget.tripType === 'RoundTrip' && (
                <div>
                  <label className="block text-xs font-semibold text-[#3f4941] mb-1">New Return Date</label>
                  <input
                    type="date"
                    min={newDepartureDate}
                    value={newReturnDate}
                    onChange={(e) => setNewReturnDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#ded5c1] text-sm"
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
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9c7e32]">Select New Onward Flight</h4>
                {onwardSearchOptions.map((opt) => (
                  <label
                    key={opt.itineraryKey}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs ${
                      chosenNewOnward?.itineraryKey === opt.itineraryKey
                        ? 'border-[#123524] bg-[#f7f1e1]'
                        : 'border-[#e5dcc9]'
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
                        <strong className="text-[#123524]">{opt.legs.map((l) => l.flightNumber).join(' + ')}</strong>{' '}
                        &bull; {formatDateOnly(opt.legs[0].flightDate)} &bull;{' '}
                        {formatTimeOnly(opt.legs[0].originLocalDeparture)} ({formatDuration(opt.totalDurationMinutes)})
                      </div>
                    </div>
                    <strong className="text-[#9c7e32]">{formatCurrency(opt.totalFare)}</strong>
                  </label>
                ))}
              </div>
            )}

            {rescheduleTarget.tripType === 'RoundTrip' && returnSearchOptions.length > 0 && (
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#9c7e32]">Select New Return Flight</h4>
                {returnSearchOptions.map((opt) => (
                  <label
                    key={opt.itineraryKey}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer text-xs ${
                      chosenNewReturn?.itineraryKey === opt.itineraryKey
                        ? 'border-[#123524] bg-[#f7f1e1]'
                        : 'border-[#e5dcc9]'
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
                        <strong className="text-[#123524]">{opt.legs.map((l) => l.flightNumber).join(' + ')}</strong>{' '}
                        &bull; {formatDateOnly(opt.legs[0].flightDate)} &bull;{' '}
                        {formatTimeOnly(opt.legs[0].originLocalDeparture)} ({formatDuration(opt.totalDurationMinutes)})
                      </div>
                    </div>
                    <strong className="text-[#9c7e32]">{formatCurrency(opt.totalFare)}</strong>
                  </label>
                ))}
              </div>
            )}

            {chosenNewOnward && (rescheduleTarget.tripType === 'OneWay' || chosenNewReturn) && (
              <div className="rounded-xl bg-[#faf8f3] border border-[#e5dcc9] p-4 space-y-3">
                <div className="flex justify-between text-sm">
                  <span>Current Paid Total:</span>
                  <strong>{formatCurrency(rescheduleTarget.totalAmount)}</strong>
                </div>
                <div className="flex justify-between text-sm">
                  <span>New Itinerary Base Total:</span>
                  <strong>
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
                  className="w-full px-3.5 py-2 rounded-xl border border-[#ded5c1] bg-white text-sm"
                />
              </div>
            )}

            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setRescheduleTarget(null)}
                className="px-4 py-2 rounded-full border border-[#ded5c1] text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!chosenNewOnward || (rescheduleTarget.tripType === 'RoundTrip' && !chosenNewReturn)}
                onClick={handleConfirmReschedule}
                className="px-5 py-2 rounded-full jetly-gold-btn text-xs font-bold"
              >
                Confirm Reschedule
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
