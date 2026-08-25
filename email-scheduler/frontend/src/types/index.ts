export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
}

export interface Sender {
  id: string;
  email: string;
  userId: string;
}

export type EmailStatus = "queued" | "sent" | "failed" | "rescheduled";

export interface ScheduledEmail {
  id: string;
  senderId: string;
  sender: Sender;
  recipient: string;
  subject: string;
  body: string;
  scheduledAt: string;
  status: EmailStatus;
  sentAt: string | null;
  createdAt: string;
}