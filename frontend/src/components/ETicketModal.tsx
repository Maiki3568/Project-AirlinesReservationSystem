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
      <DialogContent className="bg-white border-[#E6DEC8] rounded-3xl sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#9A7B2C]">
                Jetly Electronic Ticket
              </p>
              <DialogTitle className="font-display text-2xl font-bold text-[#103222]">
                Boarding &amp; Itinerary Receipt
              </DialogTitle>
            </div>
            <StatusBadge status="Paid" />
          </div>
          <DialogDescription className="text-xs text-[#5C5B52]">
            Issued upon verified payment settlement. Present e-ticket reference at airport check-in.
          </DialogDescription>
        </DialogHeader>

        {reservation && isIssued && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-[#103222] text-[#FAF7F0] p-5 grid sm:grid-cols-3 gap-4 border border-[#D4B663]/40">
              <div>
                <span className="block text-[10px] uppercase tracking-widest text-white/70">E-Ticket Number</span>
                <span className="font-mono-num text-lg font-bold text-[#E2C673]">
                  {reservation.ticketNumber}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-widest text-white/70">PNR / Confirmation</span>
                <span className="font-mono-num text-lg font-bold">{reservation.confirmationNumber}</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-widest text-white/70">Total Paid</span>
                <span className="font-mono-num text-lg font-bold text-[#E2C673]">
                  {formatCurrency(reservation.totalAmount)}
                </span>
              </div>
            </div>

            <div className="rounded-xl bg-[#FAF7F0] border border-[#E6DEC8] p-4 grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-[#6D6A61] block">Passenger / Account Holder</span>
                <strong className="text-[#103222] text-sm">{reservation.customerName}</strong>
                <div className="text-[#5C5B52]">{reservation.customerEmail}</div>
              </div>
              <div>
                <span className="text-[#6D6A61] block">Passengers &amp; Trip Type</span>
                <strong className="text-[#103222]">
                  {reservation.tripType} &bull;{' '}
                  {reservation.passengers.map((p) => `${p.quantity}x ${p.name}`).join(', ')}
                </strong>
                <div className="font-mono-num text-[#5C5B52]">Booked {formatDateTime(reservation.bookingDate)}</div>
              </div>
            </div>

            <div className="space-y-2.5">
              {reservation.legs.map((leg) => (
                <div
                  key={leg.legId}
                  className="rounded-xl border border-[#E6DEC8] bg-white p-4 space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-[#103222]">
                      <span className="px-2 py-0.5 rounded bg-[#103222] text-[#FAF7F0] text-[10px] uppercase">
                        {leg.direction}
                      </span>
                      <span className="font-mono-num">{leg.flightNumber}</span>
                      <span className="font-mono-num text-[#5C5B52]">{formatDateOnly(leg.flightDate)}</span>
                    </div>
                    <span className="text-[#7F631F] font-semibold">
                      {leg.cabinClassName} &bull; {leg.smokingOptionName}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <div className="font-mono-num text-sm font-bold text-[#103222]">
                        {formatTimeOnly(leg.originLocalCurrentDeparture || leg.originLocalDeparture)}
                      </div>
                      <div className="text-[#3C463E]">{leg.originCity} (Local)</div>
                    </div>
                    <Plane className="w-4 h-4 text-[#9A7B2C]" />
                    <div className="sm:text-right">
                      <div className="font-mono-num text-sm font-bold text-[#103222]">
                        {formatTimeOnly(leg.destinationLocalCurrentArrival || leg.destinationLocalArrival)}
                      </div>
                      <div className="text-[#3C463E]">{leg.destinationCity} (Local)</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {reservation.payments.length > 0 && (
              <div className="rounded-xl border border-[#E6DEC8] bg-[#FAF7F0]/70 p-3.5 text-xs space-y-1.5">
                <div className="font-bold text-[#103222] flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                  Payment Settlement Audit
                </div>
                {reservation.payments.map((p) => (
                  <div key={p.paymentId} className="flex flex-wrap items-center justify-between gap-2 font-mono-num text-[11px] text-[#3C463E]">
                    <span>
                      {p.paymentType} ({p.status}) &bull; {p.cardBrand || 'Card'} •••• {p.cardLast4}
                      {p.gatewayTransactionId ? ` &bull; ${p.gatewayTransactionId}` : ''}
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
            className="px-4 py-2 rounded-full border border-[#DED4BA] text-xs font-bold text-[#103222] inline-flex items-center gap-1.5 hover:bg-[#F0EAD9]"
          >
            <Printer className="w-3.5 h-3.5" />
            Print / Save E-Ticket
          </button>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-full jetly-green-btn text-xs font-bold"
          >
            Close
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
