import type { EmailStatus } from "../../types";

interface StatusBadgeProps {
  status: EmailStatus;
  timestamp?: string | null;
}

// Formats "2:30 PM" style, matching the spec's inline timestamp next to
// the scheduled badge.
function formatTime(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function StatusBadge({ status, timestamp }: StatusBadgeProps) {
  if (status === "sent") {
    return (
      <span className="inline-flex items-center rounded-full bg-mint text-brand text-xs font-medium px-2.5 py-1">
        Sent
      </span>
    );
  }

  if (status === "failed") {
    return (
      <span className="inline-flex items-center rounded-full bg-red-50 text-red-600 text-xs font-medium px-2.5 py-1">
        Failed
      </span>
    );
  }

  // queued or rescheduled — both render as the orange "scheduled" pill;
  // rescheduled just means it moved to a later hour bucket.
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 text-status-scheduled text-xs font-medium px-2.5 py-1">
      {timestamp ? formatTime(timestamp) : "Scheduled"}
    </span>
  );
}