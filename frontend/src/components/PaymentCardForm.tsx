/**
 * Demo checkout card form with client-side Luhn, brand, expiry, and CVV validation plus per-attempt idempotency keys.
 */
import React, { useMemo, useState } from 'react';
import { CreditCard, Lock, ShieldCheck } from 'lucide-react';
import { PaymentCardInput } from '../types';
import {
  detectCardBrand,
  formatCardNumberDisplay,
  formatExpiryInput,
  generateIdempotencyKey,
  validateCardInput,
} from '../utils/cardValidation';
import { formatCurrency } from '../utils/formatters';

interface PaymentCardFormProps {
  amount: number;
  busy?: boolean;
  submitLabel?: string;
  serverError?: string | null;
  defaultCardholderName?: string;
  disabled?: boolean;
  onSubmit: (payment: PaymentCardInput, idempotencyKey: string) => Promise<void> | void;
}

export const PaymentCardForm: React.FC<PaymentCardFormProps> = ({
  amount,
  busy = false,
  submitLabel,
  serverError,
  defaultCardholderName = '',
  disabled = false,
  onSubmit,
}) => {
  const [cardholderName, setCardholderName] = useState(defaultCardholderName);
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [idempotencyKey, setIdempotencyKey] = useState(() => generateIdempotencyKey());

  const brand = useMemo(() => detectCardBrand(cardNumber), [cardNumber]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || disabled) return;

    const input: PaymentCardInput = {
      cardholderName: cardholderName.trim(),
      cardNumber: cardNumber.replace(/\D/g, ''),
      cardExpiry: cardExpiry.trim(),
      cvv: cvv.replace(/\D/g, ''),
    };

    const err = validateCardInput(input);
    if (err) {
      setValidationError(err);
      return;
    }

    setValidationError(null);
    const attemptKey = idempotencyKey;
    try {
      await onSubmit(input, attemptKey);
      setCardNumber('');
      setCvv('');
      setIdempotencyKey(generateIdempotencyKey());
    } catch {
      setIdempotencyKey(generateIdempotencyKey());
    }
  };

  const displayError = validationError || serverError;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="rounded-xl bg-[#FAF7F0] border border-[#E4DCC6] p-3.5 text-xs sm:text-[13px] text-[#4C534B] space-y-1.5">
        <div className="flex items-center gap-2 font-semibold text-[#0E2D1F]">
          <ShieldCheck className="w-4 h-4 text-[#745815]" />
          <span>Simulated Payment Gateway (Demo Only — Never Enter Real Card Numbers)</span>
        </div>
        <div className="font-mono-num leading-relaxed">
          4242 4242 4242 4242 (Approve) &bull; 4000 0000 0000 0002 (Declined) &bull; 4000 0000 0000 9995 (Insufficient Funds) &bull; 4000 0000 0000 0127 (Bad CVV)
        </div>
      </div>

      {displayError && (
        <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-sm font-medium text-rose-900">
          {displayError}
        </div>
      )}

      <div>
        <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Cardholder Name *</label>
        <input
          type="text"
          value={cardholderName}
          onChange={(e) => {
            setCardholderName(e.target.value);
            setValidationError(null);
          }}
          placeholder="ALEXANDER CHEN"
          maxLength={100}
          className="w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
          required
          disabled={busy || disabled}
        />
      </div>

      <div>
        <div className="flex items-center justify-between mb-1.5">
          <label className="block text-sm font-semibold text-[#2E3830]">Card Number *</label>
          <span className="font-mono-num text-xs font-bold text-[#745815] px-2.5 py-0.5 rounded bg-[#FEF3C7] border border-[#E5C068]">
            {brand}
          </span>
        </div>
        <div className="relative">
          <CreditCard className="w-4 h-4 text-[#745815] absolute left-3.5 top-3.5" />
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={cardNumber}
            onChange={(e) => {
              setCardNumber(formatCardNumberDisplay(e.target.value));
              setValidationError(null);
            }}
            placeholder="4242 4242 4242 4242"
            maxLength={23}
            className="font-mono-num w-full pl-10 pr-3.5 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
            required
            disabled={busy || disabled}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3.5">
        <div>
          <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">Expiry (MM/YY) *</label>
          <input
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={cardExpiry}
            onChange={(e) => {
              setCardExpiry(formatExpiryInput(e.target.value));
              setValidationError(null);
            }}
            placeholder="12/29"
            maxLength={5}
            className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
            required
            disabled={busy || disabled}
          />
        </div>
        <div>
          <label className="block text-sm font-semibold text-[#2E3830] mb-1.5">
            CVV ({brand === 'Amex' ? '4' : '3'} digits) *
          </label>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            value={cvv}
            onChange={(e) => {
              setCvv(e.target.value.replace(/\D/g, '').slice(0, brand === 'Amex' ? 4 : 3));
              setValidationError(null);
            }}
            placeholder={brand === 'Amex' ? '1234' : '123'}
            maxLength={brand === 'Amex' ? 4 : 3}
            className="font-mono-num w-full px-4 py-2.5 min-h-[44px] rounded-xl border border-[#D8CEB4] bg-white text-[15px]"
            required
            disabled={busy || disabled}
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={busy || disabled}
        className="w-full py-3 min-h-[46px] rounded-full jetly-gold-btn text-sm font-bold uppercase tracking-wider inline-flex items-center justify-center gap-2"
      >
        <Lock className="w-4 h-4" />
        {busy ? 'Processing Payment...' : submitLabel || `Pay ${formatCurrency(amount)} Now`}
      </button>
    </form>
  );
};
