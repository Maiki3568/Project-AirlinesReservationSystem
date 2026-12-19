/**
 * Consistent status pill component mapping reservation, payment, and flight states to accessible colors and icons.
 */
import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  CreditCard,
  PlaneLanding,
  PlaneTakeoff,
  RotateCcw,
  XCircle,
} from 'lucide-react';

interface BadgeSpec {
  label: string;
  classes: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const STATUS_SPECS: Record<string, BadgeSpec> = {
  Confirmed: {
    label: 'Confirmed',
    classes: 'bg-[#0E2D1F] text-[#FAF7F0] border border-[#0E2D1F]',
    Icon: CheckCircle2,
  },
  Paid: {
    label: 'Paid',
    classes: 'bg-emerald-50 text-emerald-950 border border-emerald-300',
    Icon: CreditCard,
  },
  Succeeded: {
    label: 'Succeeded',
    classes: 'bg-emerald-50 text-emerald-950 border border-emerald-300',
    Icon: CheckCircle2,
  },
  Blocked: {
    label: 'Held (Unpaid)',
    classes: 'bg-[#FEF3C7] text-[#78350F] border border-[#E5C068]',
    Icon: Clock,
  },
  'On Hold (Unpaid)': {
    label: 'On Hold (Unpaid)',
    classes: 'bg-[#FEF3C7] text-[#78350F] border border-[#E5C068]',
    Icon: Clock,
  },
  Pending: {
    label: 'Pending',
    classes: 'bg-amber-50 text-amber-950 border border-amber-300',
    Icon: Clock,
  },
  Failed: {
    label: 'Failed',
    classes: 'bg-rose-50 text-rose-950 border border-rose-300',
    Icon: XCircle,
  },
  Expired: {
    label: 'Expired',
    classes: 'bg-stone-200 text-stone-900 border border-stone-300',
    Icon: Clock,
  },
  Cancelled: {
    label: 'Cancelled',
    classes: 'bg-rose-50 text-rose-950 border border-rose-300',
    Icon: XCircle,
  },
  Refunded: {
    label: 'Refunded',
    classes: 'bg-slate-100 text-slate-900 border border-slate-300',
    Icon: RotateCcw,
  },
  PartiallyRefunded: {
    label: 'Partially Refunded',
    classes: 'bg-slate-100 text-slate-900 border border-slate-300',
    Icon: RotateCcw,
  },
  Scheduled: {
    label: 'Scheduled',
    classes: 'bg-emerald-50 text-emerald-950 border border-emerald-300',
    Icon: CheckCircle2,
  },
  Delayed: {
    label: 'Delayed',
    classes: 'bg-amber-100 text-amber-950 border border-amber-400',
    Icon: AlertTriangle,
  },
  Departed: {
    label: 'Departed',
    classes: 'bg-sky-50 text-sky-950 border border-sky-300',
    Icon: PlaneTakeoff,
  },
  Arrived: {
    label: 'Arrived',
    classes: 'bg-stone-100 text-stone-900 border border-stone-300',
    Icon: PlaneLanding,
  },
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const spec = STATUS_SPECS[status] ?? {
    label: status,
    classes: 'bg-stone-100 text-stone-900 border border-stone-200',
    Icon: Clock,
  };
  const { Icon } = spec;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs sm:text-[13px] font-semibold tracking-wide whitespace-nowrap ${spec.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {spec.label}
    </span>
  );
};
