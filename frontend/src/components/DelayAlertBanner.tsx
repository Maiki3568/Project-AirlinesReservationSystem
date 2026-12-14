import React from 'react';
import { AlertTriangle, Clock } from 'lucide-react';

interface DelayAlertBannerProps {
  flightNumber?: string;
  routeLabel?: string;
  notice?: string | null;
  scheduledDeparture?: string | null;
  updatedDeparture?: string | null;
  scheduledArrival?: string | null;
  updatedArrival?: string | null;
  compact?: boolean;
}

export const DelayAlertBanner: React.FC<DelayAlertBannerProps> = ({
  flightNumber,
  routeLabel,
  notice,
  scheduledDeparture,
  updatedDeparture,
  scheduledArrival,
  updatedArrival,
  compact = false,
}) => {
  return (
    <div
      role="alert"
      className={`relative z-10 rounded-xl border border-amber-400 bg-gradient-to-r from-amber-50 via-[#FFF8E6] to-rose-50/70 shadow-sm ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="w-9 h-9 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-amber-900 text-amber-50 text-[10px] font-bold uppercase tracking-widest">
              Schedule Disruption Notice
            </span>
            {flightNumber && (
              <span className="font-mono-num text-xs font-semibold text-amber-950">
                Flight {flightNumber}
                {routeLabel ? ` · ${routeLabel}` : ''}
              </span>
            )}
          </div>
          <p className="mt-1.5 text-sm font-medium text-amber-950 leading-snug">
            {notice || 'This flight is experiencing an operational schedule adjustment. Please review updated local boarding times.'}
          </p>
          {(scheduledDeparture || updatedDeparture) && (
            <div className="mt-2.5 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-amber-950">
              {scheduledDeparture && updatedDeparture && (
                <div className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                  <span className="text-amber-800">Departure:</span>
                  <span className="font-mono-num line-through text-amber-700/80">{scheduledDeparture}</span>
                  <span className="font-mono-num font-bold text-rose-900">{updatedDeparture}</span>
                </div>
              )}
              {scheduledArrival && updatedArrival && (
                <div className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-700" />
                  <span className="text-amber-800">Arrival:</span>
                  <span className="font-mono-num line-through text-amber-700/80">{scheduledArrival}</span>
                  <span className="font-mono-num font-bold text-rose-900">{updatedArrival}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
