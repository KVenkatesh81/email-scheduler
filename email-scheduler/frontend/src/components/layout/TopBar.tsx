import { Search, SlidersHorizontal, RotateCw } from "lucide-react";

interface TopBarProps {
  search: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  refreshing: boolean;
}

export default function TopBar({ search, onSearchChange, onRefresh, refreshing }: TopBarProps) {
  return (
    <div className="flex items-center gap-3 px-6 py-4 border-b border-gray-100">
      <div className="flex-1 relative max-w-md">
        <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search emails"
          className="w-full rounded-lg border border-gray-200 pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
        />
      </div>
      <button
        type="button"
        aria-label="Filter"
        className="h-9 w-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50"
      >
        <SlidersHorizontal size={16} />
      </button>
      <button
        type="button"
        aria-label="Refresh"
        onClick={onRefresh}
        className="h-9 w-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:bg-gray-50"
      >
        <RotateCw size={16} className={refreshing ? "animate-spin" : ""} />
      </button>
    </div>
  );
}