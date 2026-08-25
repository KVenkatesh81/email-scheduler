import { useRef, useState, type KeyboardEvent } from "react";
import { X, Upload } from "lucide-react";
import { api } from "../../lib/api";

interface RecipientChipInputProps {
  recipients: string[];
  onChange: (recipients: string[]) => void;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RecipientChipInput({ recipients, onChange }: RecipientChipInputProps) {
  const [draft, setDraft] = useState("");
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  function commitDraft() {
    const email = draft.trim().replace(/,$/, "");
    if (email && EMAIL_REGEX.test(email) && !recipients.includes(email)) {
      onChange([...recipients, email]);
    }
    setDraft("");
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter" || e.key === "," || e.key === "Tab") {
      if (draft.trim()) {
        e.preventDefault();
        commitDraft();
      }
    } else if (e.key === "Backspace" && !draft && recipients.length > 0) {
      onChange(recipients.slice(0, -1));
    }
  }

  function removeChip(email: string) {
    onChange(recipients.filter((r) => r !== email));
  }

  async function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await api.post<{ emails: string[]; count: number }>("/leads/upload", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const merged = Array.from(new Set([...recipients, ...res.data.emails]));
      onChange(merged);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  return (
    <div className="flex-1">
      <div className="flex flex-wrap items-center gap-1.5 border-b border-gray-200 py-1.5 focus-within:border-brand transition-colors">
        {recipients.map((email) => (
          <span
            key={email}
            className="inline-flex items-center gap-1 bg-gray-100 text-gray-700 text-xs rounded-full pl-2.5 pr-1.5 py-1"
          >
            {email}
            <button type="button" onClick={() => removeChip(email)} className="hover:text-red-500">
              <X size={12} />
            </button>
          </span>
        ))}
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={handleKeyDown}
          onBlur={commitDraft}
          placeholder={recipients.length === 0 ? "Add recipients" : ""}
          className="flex-1 min-w-[120px] outline-none text-sm py-0.5"
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={uploading}
          className="ml-auto flex items-center gap-1 text-xs text-brand font-medium hover:underline disabled:opacity-50 shrink-0"
        >
          <Upload size={13} />
          {uploading ? "Uploading..." : "Upload List"}
        </button>
        <input ref={fileInputRef} type="file" accept=".csv,.txt" onChange={handleFileUpload} className="hidden" />
      </div>
      {recipients.length > 0 && (
        <p className="text-xs text-gray-400 mt-1">{recipients.length} recipient{recipients.length !== 1 ? "s" : ""}</p>
      )}
    </div>
  );
}