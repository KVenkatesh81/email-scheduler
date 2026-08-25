import { Star } from "lucide-react";
import StatusBadge from "./ui/StatusBadge";
import type { ScheduledEmail } from "../types";

interface EmailRowProps {
  email: ScheduledEmail;
}

// Strips HTML from the rich-text body down to a short plain-text preview,
// same idea as Gmail's " - " snippet after the subject.
function toPreview(html: string, maxLen = 80): string {
  const text = html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return text.length > maxLen ? text.slice(0, maxLen) + "…" : text;
}

export default function EmailRow({ email }: EmailRowProps) {
  return (
    <div className="flex items-center gap-4 px-6 py-4 hover:bg-mint/40 transition-colors cursor-default group">
      <div className="flex-1 min-w-0 flex items-baseline gap-2">
        <span className="font-semibold text-gray-900 shrink-0">To: {email.recipient}</span>
        <StatusBadge status={email.status} timestamp={email.status === "sent" ? email.sentAt : email.scheduledAt} />
        <span className="font-medium text-gray-800 shrink-0">{email.subject}</span>
        <span className="text-gray-400 truncate">- {toPreview(email.body)}</span>
      </div>
      <button
        type="button"
        aria-label="Star"
        className="text-gray-300 hover:text-status-scheduled opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
      >
        <Star size={18} />
      </button>
    </div>
  );
}