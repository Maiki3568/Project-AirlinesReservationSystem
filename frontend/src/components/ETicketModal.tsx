/**
 * Electronic ticket receipt modal rendered strictly for Confirmed reservations with an issued ticket number.
 */
import React from 'react';
import { CheckCircle2, Plane, Printer } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from './ui/dialog';
import { StatusBadge } from './StatusBadge';
import { ReservationDetail } from '../types';
import { formatCurrency, formatDateOnly, formatDateTime, formatTimeOnly } from '../utils/formatters';

interface ETicketModalProps {
  reservation: ReservationDetail | null;
  onClose: () => void;
}

export const ETicketModal: React.FC<ETicketModalProps> = ({ reservation, onClose }) => {
  const isIssued = Boolean(reservation && reservation.status === 'Confirmed' && reservation.ticketNumber);

  return (
    <Dialog open={Boolean(isIssued)} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="bg-white border-[#E4DCC6] rounded-3xl sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-[#745815]">
                Jetly Electronic Ticket
              </p>
              <DialogTitle className="font-display text-2xl sm:text-[1.7rem] font-extrabold text-[#0E2D1F]">
                Boarding and Itinerary Receipt
              </DialogTitle>
            </div>
            <StatusBadge status="Paid" />
          </div>
          <DialogDescription className="text-sm text-[#4C534B]">
            Issued upon verified payment settlement. Present e-ticket reference at airport check-in.
          </DialogDescription>
        </DialogHeader>

        {reservation && isIssued && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#0E2D1F] text-[#FAF7F0] p-5 grid sm:grid-cols-3 gap-4 border border-[#D9BA63]/45">
              <div>
                <span className="block text-xs uppercase tracking-widest text-white/75">E-Ticket Number</span>
                <span className="font-mono-num text-xl font-bold text-[#E5C97B]">
                  {reservation.ticketNumber}
                </span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-widest text-white/75">PNR / Confirmation</span>
                <span className="font-mono-num text-xl font-bold">{reservation.confirmationNumber}</span>
              </div>
              <div>
                <span className="block text-xs uppercase tracking-widest text-white/75">Total Paid</span>
                <span className="font-mono-num text-xl font-bold text-[#E5C97B]">
                  {formatCurrency(reservation.totalAmount)}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF7F0] border border-[#E4DCC6] p-4 grid sm:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-[#4C534B] block text-xs uppercase tracking-wider font-semibold">Passenger / Account Holder</span>
                <strong className="text-[#0E2D1F] text-base">{reservation.customerName}</strong>
                <div className="text-[#4C534B]">{reservation.customerEmail}</div>
              </div>
              <div>
                <span className="text-[#4C534B] block text-xs uppercase tracking-wider font-semibold">Passengers and Trip Type</span>
                <strong className="text-[#0E2D1F] text-base">
                  {reservation.tripType} &bull;{' '}
                  {reservation.passengers.map((p) => `${p.quantity}x ${p.name}`).join(', ')}
                </strong>
                <div className="font-mono-num text-xs text-[#4C534B] mt-0.5">Booked {formatDateTime(reservation.bookingDate)}</div>
              </div>
            </div>

            <div className="space-y-3">
              {reservation.legs.map((leg) => (
                <div
                  key={leg.legId}
                  className="rounded-xl border border-[#E4DCC6] bg-white p-4 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <div className="flex items-center gap-2 font-bold text-[#0E2D1F]">
                      <span className="px-2.5 py-0.5 rounded bg-[#0E2D1F] text-[#FAF7F0] text-xs uppercase">
                        {leg.direction}
                      </span>
                      <span className="font-mono-num">{leg.flightNumber}</span>
                      <span className="font-mono-num text-[#4C534B]">{formatDateOnly(leg.flightDate)}</span>
                    </div>
                    <span className="text-[#745815] font-semibold">
                      {leg.cabinClassName} &bull; {leg.smokingOptionName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
                    <div>
                      <div className="font-mono-num text-base font-bold text-[#0E2D1F]">
                        {formatTimeOnly(leg.originLocalCurrentDeparture || leg.originLocalDeparture)}
                      </div>
                      <div className="text-[#2E3830]">{leg.originCity} (Local)</div>
                    </div>
                    <Plane className="w-5 h-5 text-[#745815]" />
                    <div className="sm:text-right">
                      <div className="font-mono-num text-base font-bold text-[#0E2D1F]">
                        {formatTimeOnly(leg.destinationLocalCurrentArrival || leg.destinationLocalArrival)}
                      </div>
                      <div className="text-[#2E3830]">{leg.destinationCity} (Local)</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {reservation.payments.length > 0 && (
              <div className="rounded-xl border border-[#E4DCC6] bg-[#FAF7F0]/80 p-4 text-sm space-y-1.5">
                <div className="font-bold text-[#0E2D1F] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-700" />
                  Payment Settlement Audit
                </div>
                {reservation.payments.map((p) => (
                  <div key={p.paymentId} className="flex flex-wrap items-center justify-between gap-2 font-mono-num text-xs sm:text-sm text-[#2E3830]">
                    <span>
                      {p.paymentType} ({p.status}) &bull; {p.cardBrand || 'Card'} •••• {p.cardLast4}
                      {p.gatewayTransactionId ? ` \u2022 ${p.gatewayTransactionId}` : ''}
                    </span>
                    <strong>{formatCurrency(p.amount)}</strong>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <DialogFooter className="gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="px-5 py-2.5 min-h-[42px] rounded-full border border-[#D8CEB4] text-sm font-bold text-[#0E2D1F] inline-flex items-center gap-2 hover:bg-[#EFE9DA] transition-colors"
          >
            <Printer className="w-4 h-4" />
            Print / Save E-Ticket
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 min-h-[42px] rounded-full jetly-green-btn text-sm font-bold"
          >
            Close
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
