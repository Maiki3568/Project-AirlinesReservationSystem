/**
 * High-contrast schedule disruption alert displaying original versus revised local flight times.
 */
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
      className={`relative z-20 rounded-xl border border-amber-400 border-l-4 border-l-amber-600 bg-gradient-to-r from-[#FFF8E6] via-[#FFFBF0] to-rose-50/75 shadow-sm ${
        compact ? 'p-4' : 'p-4 sm:p-5'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center shrink-0 shadow-xs">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-amber-900 text-amber-50 text-xs font-bold uppercase tracking-wider">
              <span className="w-2 h-2 rounded-full bg-amber-300 motion-safe:animate-pulse" />
              Schedule Disruption Notice
            </span>
            {flightNumber && (
              <span className="font-mono-num text-sm font-bold text-amber-950">
                Flight {flightNumber}
                {routeLabel ? ` · ${routeLabel.replace(/->/g, '→')}` : ''}
              </span>
            )}
          </div>
          <p className="mt-2 text-sm sm:text-[15px] font-medium text-amber-950 leading-relaxed">
            {notice || 'This flight is experiencing an operational schedule adjustment. Please review updated local boarding times.'}
          </p>
          {(scheduledDeparture || updatedDeparture) && (
            <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs sm:text-sm text-amber-950">
              {scheduledDeparture && updatedDeparture && (
                <div className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-white/80 border border-amber-300/80 px-3 py-1.5">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="text-amber-900 font-semibold">Departure:</span>
                  <span className="font-mono-num line-through text-amber-800">{scheduledDeparture}</span>
                  <span aria-hidden="true" className="text-amber-700 font-bold">→</span>
                  <span className="font-mono-num font-bold text-rose-900">{updatedDeparture}</span>
                </div>
              )}
              {scheduledArrival && updatedArrival && (
                <div className="inline-flex flex-wrap items-center gap-2 rounded-lg bg-white/80 border border-amber-300/80 px-3 py-1.5">
                  <Clock className="w-4 h-4 text-amber-700 shrink-0" />
                  <span className="text-amber-900 font-semibold">Arrival:</span>
                  <span className="font-mono-num line-through text-amber-800">{scheduledArrival}</span>
                  <span aria-hidden="true" className="text-amber-700 font-bold">→</span>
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
