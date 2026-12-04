import React from 'react';

const STYLE_MAP: Record<string, string> = {
  Confirmed: 'bg-[#123524] text-white',
  Blocked: 'bg-[#B49642] text-white',
  Cancelled: 'bg-rose-100 text-rose-800 border border-rose-200',
  Scheduled: 'bg-emerald-50 text-emerald-800 border border-emerald-200',
  Delayed: 'bg-amber-100 text-amber-800 border border-amber-300',
  Departed: 'bg-sky-100 text-sky-800 border border-sky-200',
  Arrived: 'bg-stone-100 text-stone-700 border border-stone-200',
};

export const StatusBadge: React.FC<{ status: string }> = ({ status }) => {
  const label = status === 'Blocked' ? 'Reserved (On Hold)' : status;
  const cls = STYLE_MAP[status] || 'bg-stone-100 text-stone-700';
  return (
    <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold tracking-wide ${cls}`}>
      {label}
    </span>
  );
};
