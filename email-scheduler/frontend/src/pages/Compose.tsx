import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Paperclip, Clock, ChevronDown } from "lucide-react";
import RecipientChipInput from "../components/compose/RecipientChipInput";
import RichTextEditor from "../components/compose/RichTextEditor";
import SendLaterPopover from "../components/compose/SendLaterPopover";
import { useSenders } from "../hooks/useSenders";
import { api } from "../lib/api";
import { env } from "../lib/env";

export default function Compose() {
  const navigate = useNavigate();
  const { senders, loading: sendersLoading, addSender } = useSenders();

  const [senderId, setSenderId] = useState("");
  const [addingSender, setAddingSender] = useState(false);
  const [newSenderEmail, setNewSenderEmail] = useState("");
  const [addSenderError, setAddSenderError] = useState<string | null>(null);
  const [recipients, setRecipients] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [delayMs, setDelayMs] = useState(env.defaultDelayMs);
  const [hourlyLimit, setHourlyLimit] = useState(env.defaultHourlyLimit);
  const [attachments, setAttachments] = useState<File[]>([]);
  const [sendLaterOpen, setSendLaterOpen] = useState(false);
  const [scheduledFor, setScheduledFor] = useState<Date | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const effectiveSenderId = senderId || senders[0]?.id || "";

  async function handleAddSender() {
    setAddSenderError(null);
    if (!newSenderEmail.trim()) return;
    try {
      const sender = await addSender(newSenderEmail.trim());
      setSenderId(sender.id);
      setNewSenderEmail("");
      setAddingSender(false);
    } catch (err: any) {
      setAddSenderError(err?.response?.data?.error ?? "Failed to add sender.");
    }
  }

  async function handleSubmit() {
    setError(null);
    if (!effectiveSenderId) return setError("Add a sender first.");
    if (recipients.length === 0) return setError("Add at least one recipient.");
    if (!subject.trim()) return setError("Subject is required.");

    setSubmitting(true);
    try {
      await api.post("/schedule", {
        senderId: effectiveSenderId,
        subject,
        body,
        recipients,
        startTime: scheduledFor ? scheduledFor.toISOString() : undefined,
        delayBetweenEmails: delayMs,
        hourlyLimit,
      });
      navigate("/dashboard");
    } catch (err: any) {
      setError(err?.response?.data?.error ?? "Failed to schedule email.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <header className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate("/dashboard")}
            aria-label="Back"
            className="h-8 w-8 rounded-full flex items-center justify-center text-gray-500 hover:bg-gray-50"
          >
            <ArrowLeft size={18} />
          </button>
          <h1 className="font-semibold text-lg text-gray-900">Compose New Email</h1>
        </div>

        <div className="flex items-center gap-2 relative">
          <button
            type="button"
            aria-label="Attach"
            className="h-9 w-9 rounded-lg flex items-center justify-center text-gray-500 hover:bg-gray-50"
            onClick={() => document.getElementById("attachment-input")?.click()}
          >
            <Paperclip size={17} />
          </button>
          <input
            id="attachment-input"
            type="file"
            multiple
            className="hidden"
            onChange={(e) => setAttachments((prev) => [...prev, ...Array.from(e.target.files ?? [])])}
          />
          <button
            type="button"
            aria-label="Send later"
            onClick={() => setSendLaterOpen((v) => !v)}
            className={`h-9 w-9 rounded-lg flex items-center justify-center hover:bg-gray-50 ${
              scheduledFor ? "text-brand bg-mint" : "text-gray-500"
            }`}
          >
            <Clock size={17} />
          </button>
          {sendLaterOpen && (
            <SendLaterPopover
              onCancel={() => setSendLaterOpen(false)}
              onDone={(date) => {
                setScheduledFor(date);
                setSendLaterOpen(false);
              }}
            />
          )}
          <button
            type="button"
            onClick={handleSubmit}
            disabled={submitting}
            className="rounded-full bg-brand text-white text-sm font-medium px-5 py-2 disabled:opacity-50"
          >
            {submitting ? "Sending..." : scheduledFor ? "Send Later" : "Send"}
          </button>
        </div>
      </header>

      <div className="max-w-3xl mx-auto px-6 py-8 space-y-5">
        {error && <div className="text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2">{error}</div>}

        {scheduledFor && (
          <div className="text-sm text-brand bg-mint rounded-lg px-3 py-2">
            Scheduled for {scheduledFor.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}
          </div>
        )}

        <FormRow label="From">
          {addingSender ? (
            <div className="flex items-center gap-2">
              <input
                type="email"
                autoFocus
                value={newSenderEmail}
                onChange={(e) => setNewSenderEmail(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddSender()}
                placeholder="new-sender@example.com"
                className="flex-1 border-b border-gray-200 py-1.5 text-sm outline-none focus:border-brand"
              />
              <button type="button" onClick={handleAddSender} className="text-xs text-brand font-medium hover:underline shrink-0">
                Add
              </button>
              <button
                type="button"
                onClick={() => {
                  setAddingSender(false);
                  setAddSenderError(null);
                }}
                className="text-xs text-gray-400 hover:underline shrink-0"
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="relative flex items-center gap-3">
              <select
                value={effectiveSenderId}
                onChange={(e) => setSenderId(e.target.value)}
                disabled={sendersLoading || senders.length === 0}
                className="flex-1 appearance-none border-b border-gray-200 py-1.5 pr-6 text-sm outline-none focus:border-brand bg-transparent"
              >
                {senders.length === 0 && <option value="">No senders yet</option>}
                {senders.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.email}
                  </option>
                ))}
              </select>
              <ChevronDown size={14} className="absolute right-24 top-2.5 text-gray-400 pointer-events-none" />
              <button
                type="button"
                onClick={() => setAddingSender(true)}
                className="text-xs text-brand font-medium hover:underline shrink-0"
              >
                + Add sender
              </button>
            </div>
          )}
          {addSenderError && <p className="text-xs text-red-500 mt-1">{addSenderError}</p>}
        </FormRow>

        <FormRow label="To">
          <RecipientChipInput recipients={recipients} onChange={setRecipients} />
        </FormRow>

        <FormRow label="Subject">
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Subject"
            className="w-full border-b border-gray-200 py-1.5 text-sm outline-none focus:border-brand"
          />
        </FormRow>

        <div className="flex gap-8">
          <FormRow label="Delay between 2 emails (ms)">
            <input
              type="number"
              min={0}
              value={delayMs}
              onChange={(e) => setDelayMs(Number(e.target.value))}
              className="w-32 border-b border-gray-200 py-1.5 text-sm outline-none focus:border-brand"
            />
          </FormRow>
          <FormRow label="Hourly Limit">
            <input
              type="number"
              min={1}
              value={hourlyLimit}
              onChange={(e) => setHourlyLimit(Number(e.target.value))}
              className="w-32 border-b border-gray-200 py-1.5 text-sm outline-none focus:border-brand"
            />
          </FormRow>
        </div>

        <RichTextEditor content={body} onChange={setBody} />

        {attachments.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {attachments.map((file, i) => (
              <div
                key={i}
                className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-1.5 text-xs text-gray-600"
              >
                <Paperclip size={12} />
                <span className="max-w-[140px] truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                  className="text-gray-400 hover:text-red-500"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function FormRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-6">
      <label className="w-40 shrink-0 text-sm text-gray-500 pt-2">{label}</label>
      <div className="flex-1">{children}</div>
    </div>
  );
}