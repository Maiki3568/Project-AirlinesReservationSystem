import React from 'react';
import { CancellationPolicy } from '../types';

export const CancellationPolicyTable: React.FC<{ policies: CancellationPolicy[] }> = ({ policies }) => {
  if (policies.length === 0) return null;
  return (
    <div className="rounded-xl border border-[#ece5d5] bg-[#faf8f3] p-4">
      <h4 className="font-display text-sm font-bold text-[#123524] mb-2">
        Ticket Cancellation and Refund Schedule
      </h4>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead>
            <tr className="border-b border-[#e5dcc9] text-[#6d6a61]">
              <th className="py-1.5 pr-3 font-semibold">Days Before Departure</th>
              <th className="py-1.5 pr-3 font-semibold">Refund %</th>
              <th className="py-1.5 font-semibold">Policy Details</th>
            </tr>
          </thead>
          <tbody>
            {policies.map((p) => (
              <tr key={p.policyId} className="border-b border-[#f0eadc] last:border-b-0">
                <td className="py-1.5 pr-3 font-medium text-[#123524]">
                  {p.minDaysBefore} – {p.maxDaysBefore} days
                </td>
                <td className="py-1.5 pr-3 font-bold text-[#9c7e32]">{p.refundPercent}%</td>
                <td className="py-1.5 text-[#5b5952]">{p.description || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};
