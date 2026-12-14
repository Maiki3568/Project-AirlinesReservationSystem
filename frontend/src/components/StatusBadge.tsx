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
    classes: 'bg-[#103222] text-[#FAF7F0] border border-[#103222]',
    Icon: CheckCircle2,
  },
  Paid: {
    label: 'Paid',
    classes: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
    Icon: CreditCard,
  },
  Succeeded: {
    label: 'Succeeded',
    classes: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
    Icon: CheckCircle2,
  },
  Blocked: {
    label: 'Held (Unpaid)',
    classes: 'bg-[#FBF5E6] text-[#6E5415] border border-[#DEC98A]',
    Icon: Clock,
  },
  'On Hold (Unpaid)': {
    label: 'On Hold (Unpaid)',
    classes: 'bg-[#FBF5E6] text-[#6E5415] border border-[#DEC98A]',
    Icon: Clock,
  },
  Pending: {
    label: 'Pending',
    classes: 'bg-amber-50 text-amber-900 border border-amber-200',
    Icon: Clock,
  },
  Failed: {
    label: 'Failed',
    classes: 'bg-rose-50 text-rose-900 border border-rose-200',
    Icon: XCircle,
  },
  Expired: {
    label: 'Expired',
    classes: 'bg-stone-200 text-stone-800 border border-stone-300',
    Icon: Clock,
  },
  Cancelled: {
    label: 'Cancelled',
    classes: 'bg-rose-50 text-rose-900 border border-rose-200',
    Icon: XCircle,
  },
  Refunded: {
    label: 'Refunded',
    classes: 'bg-slate-100 text-slate-800 border border-slate-300',
    Icon: RotateCcw,
  },
  PartiallyRefunded: {
    label: 'Partially Refunded',
    classes: 'bg-slate-100 text-slate-800 border border-slate-300',
    Icon: RotateCcw,
  },
  Scheduled: {
    label: 'Scheduled',
    classes: 'bg-emerald-50 text-emerald-900 border border-emerald-200',
    Icon: CheckCircle2,
  },
  Delayed: {
    label: 'Delayed',
    classes: 'bg-amber-100 text-amber-950 border border-amber-300',
    Icon: AlertTriangle,
  },
  Departed: {
    label: 'Departed',
    classes: 'bg-sky-50 text-sky-900 border border-sky-200',
    Icon: PlaneTakeoff,
  },
  Arrived: {
    label: 'Arrived',
    classes: 'bg-stone-100 text-stone-800 border border-stone-300',
    Icon: PlaneLanding,
  },
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const spec = STATUS_SPECS[status] ?? {
    label: status,
    classes: 'bg-stone-100 text-stone-800 border border-stone-200',
    Icon: Clock,
  };
  const { Icon } = spec;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold tracking-wide whitespace-nowrap ${spec.classes}`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      {spec.label}
    </span>
  );
};
