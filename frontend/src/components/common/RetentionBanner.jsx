import React from 'react';
import { Info } from 'lucide-react';

/**
 * Displays the backend-reported telemetry retention notice consistently across
 * monitoring views when the selected time range exceeds the TTL retention window.
 */
export default function RetentionBanner({ exceedsRetention, range, retentionDays = 7 }) {
  if (!exceedsRetention) return null;

  return (
    <div
      role="status"
      className="flex items-center gap-2 rounded-lg border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-4 py-2.5 text-xs text-[#FCD34D]"
    >
      <Info className="h-4 w-4 shrink-0" />
      <span>
        Selected range ({range}) exceeds the configured {retentionDays}-day data retention window.
        Showing all available records.
      </span>
    </div>
  );
}
