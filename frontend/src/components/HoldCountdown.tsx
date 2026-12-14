import React, { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';

interface HoldCountdownProps {
  expiresAtUtc?: string | null;
  confirmByDate?: string | null;
  onExpired?: () => void;
}

function getTargetTimestamp(expiresAtUtc?: string | null, confirmByDate?: string | null): number | null {
  if (expiresAtUtc) {
    const raw = expiresAtUtc.endsWith('Z') ? expiresAtUtc : `${expiresAtUtc}Z`;
    const ms = new Date(raw).getTime();
    if (!Number.isNaN(ms)) return ms;
  }
  if (confirmByDate) {
    const ms = new Date(`${confirmByDate.split('T')[0]}T23:59:59Z`).getTime();
    if (!Number.isNaN(ms)) return ms;
  }
  return null;
}

export const HoldCountdown: React.FC<HoldCountdownProps> = ({
  expiresAtUtc,
  confirmByDate,
  onExpired,
}) => {
  const targetMs = getTargetTimestamp(expiresAtUtc, confirmByDate);
  const [remainingSec, setRemainingSec] = useState<number>(() =>
    targetMs ? Math.max(0, Math.floor((targetMs - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    if (!targetMs) return;
    const tick = () => {
      const diff = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
      setRemainingSec(diff);
      if (diff === 0 && onExpired) {
        onExpired();
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [targetMs, onExpired]);

  if (!targetMs) return null;

  const isExpired = remainingSec <= 0;
  const isUrgent = remainingSec > 0 && remainingSec <= 300;
  const days = Math.floor(remainingSec / 86400);
  const hours = Math.floor((remainingSec % 86400) / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;

  const formatted = isExpired
    ? 'Hold Expired'
    : days > 0
    ? `${days}d ${String(hours).padStart(2, '0')}h ${String(minutes).padStart(2, '0')}m`
    : `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold font-mono-num border ${
        isExpired || isUrgent
          ? 'bg-rose-50 text-rose-900 border-rose-200'
          : 'bg-[#FBF5E6] text-[#6E5415] border-[#DEC98A]'
      }`}
    >
      <Clock className="w-3.5 h-3.5 shrink-0" />
      <span>{isExpired ? 'Hold Expired' : `Pay within ${formatted}`}</span>
    </span>
  );
};
