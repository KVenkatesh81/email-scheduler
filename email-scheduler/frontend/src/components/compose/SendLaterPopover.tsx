import { useState } from "react";
import { CalendarClock } from "lucide-react";

interface SendLaterPopoverProps {
  onCancel: () => void;
  onDone: (date: Date) => void;
}

function nextDayAt(hour: number, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(hour, minute, 0, 0);
  return d;
}

const QUICK_PICKS: { label: string; getValue: () => Date }[] = [
  { label: "Tomorrow", getValue: () => nextDayAt(9, 0) },
  { label: "Tomorrow 10:00 AM", getValue: () => nextDayAt(10, 0) },
  { label: "Tomorrow 11:00 AM", getValue: () => nextDayAt(11, 0) },
  { label: "Tomorrow 3:00 PM", getValue: () => nextDayAt(15, 0) },
];

export default function SendLaterPopover({ onCancel, onDone }: SendLaterPopoverProps) {
  const [selected, setSelected] = useState<Date | null>(null);
  const [customValue, setCustomValue] = useState("");

  return (
    <div className="absolute right-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-xl shadow-lg z-20 p-4">
      <p className="font-medium text-gray-900 mb-3">Send Later</p>

      <label className="flex items-center gap-2 border border-gray-200 rounded-lg px-3 py-2 mb-3 cursor-pointer hover:border-brand transition-colors">
        <CalendarClock size={16} className="text-gray-400 shrink-0" />
        <input
          type="datetime-local"
          value={customValue}
          onChange={(e) => {
            setCustomValue(e.target.value);
            if (e.target.value) setSelected(new Date(e.target.value));
          }}
          className="flex-1 text-sm outline-none"
        />
      </label>

      <div className="space-y-1 mb-4">
        {QUICK_PICKS.map((pick) => (
          <button
            key={pick.label}
            type="button"
            onClick={() => {
              const value = pick.getValue();
              setSelected(value);
              setCustomValue("");
            }}
            className={`w-full text-left text-sm rounded-lg px-3 py-2 transition-colors ${
              selected && selected.getTime() === pick.getValue().getTime()
                ? "bg-mint text-brand"
                : "hover:bg-gray-50 text-gray-700"
            }`}
          >
            {pick.label}
          </button>
        ))}
      </div>

      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="text-sm text-gray-500 px-3 py-1.5 rounded-full hover:bg-gray-50"
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!selected}
          onClick={() => selected && onDone(selected)}
          className="text-sm bg-brand text-white px-4 py-1.5 rounded-full font-medium disabled:opacity-40"
        >
          Done
        </button>
      </div>
    </div>
  );
}