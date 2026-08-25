import { Inbox, Send } from "lucide-react";
import EmailRow from "./EmailRow";
import EmailListSkeleton from "./ui/EmailListSkeleton";
import EmptyState from "./ui/EmptyState";
import type { ScheduledEmail } from "../types";

interface EmailListProps {
  emails: ScheduledEmail[];
  loading: boolean;
  kind: "scheduled" | "sent";
}

export default function EmailList({ emails, loading, kind }: EmailListProps) {
  if (loading) return <EmailListSkeleton />;

  if (emails.length === 0) {
    return kind === "scheduled" ? (
      <EmptyState
        icon={<Inbox size={20} />}
        title="Nothing scheduled"
        description="Emails you schedule will show up here until they're sent."
      />
    ) : (
      <EmptyState
        icon={<Send size={20} />}
        title="No sent emails yet"
        description="Once a scheduled email goes out, it'll appear here."
      />
    );
  }

  return (
    <div className="divide-y divide-gray-100">
      {emails.map((email) => (
        <EmailRow key={email.id} email={email} />
      ))}
    </div>
  );
}