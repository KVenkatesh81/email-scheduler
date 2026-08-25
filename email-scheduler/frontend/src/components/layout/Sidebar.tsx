import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Clock, Send, ChevronDown, Mail } from "lucide-react";
import Avatar from "../ui/Avatar";
import { useAuth } from "../../context/AuthContext";

interface SidebarProps {
  activeTab: "scheduled" | "sent";
  onTabChange: (tab: "scheduled" | "sent") => void;
  scheduledCount: number;
  sentCount: number;
}

export default function Sidebar({ activeTab, onTabChange, scheduledCount, sentCount }: SidebarProps) {
  const { user, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <aside className="w-64 shrink-0 bg-white border-r border-gray-100 flex flex-col h-screen">
      <div className="flex items-center gap-2 px-6 py-5">
        <div className="h-7 w-7 rounded-lg bg-brand flex items-center justify-center text-white">
          <Mail size={16} />
        </div>
        <span className="font-semibold text-gray-900">Scheduler</span>
      </div>

      <div className="px-4 relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-gray-50 transition-colors"
        >
          <Avatar name={user?.name ?? ""} src={user?.avatar} />
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-gray-900 truncate">{user?.name}</p>
            <p className="text-xs text-gray-400 truncate">{user?.email}</p>
          </div>
          <ChevronDown size={16} className="text-gray-400 shrink-0" />
        </button>

        {menuOpen && (
          <div className="absolute left-4 right-4 top-full mt-1 bg-white border border-gray-100 rounded-xl shadow-lg z-10 overflow-hidden">
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate("/login");
              }}
              className="w-full text-left px-4 py-2.5 text-sm text-gray-700 hover:bg-mint transition-colors"
            >
              Logout
            </button>
          </div>
        )}
      </div>

      <div className="px-4 mt-4">
        <button
          type="button"
          onClick={() => navigate("/compose")}
          className="w-full rounded-full border border-brand text-brand font-medium text-sm py-2.5 hover:bg-mint transition-colors"
        >
          Compose
        </button>
      </div>

      <div className="px-6 mt-6 mb-2">
        <span className="text-xs font-semibold text-gray-400 tracking-wide uppercase">Core</span>
      </div>

      <nav className="px-3 space-y-1">
        <NavItem
          icon={<Clock size={17} />}
          label="Scheduled"
          count={scheduledCount}
          active={activeTab === "scheduled"}
          onClick={() => onTabChange("scheduled")}
        />
        <NavItem
          icon={<Send size={17} />}
          label="Sent"
          count={sentCount}
          active={activeTab === "sent"}
          onClick={() => onTabChange("sent")}
        />
      </nav>
    </aside>
  );
}

interface NavItemProps {
  icon: React.ReactNode;
  label: string;
  count: number;
  active: boolean;
  onClick: () => void;
}

function NavItem({ icon, label, count, active, onClick }: NavItemProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
        active ? "bg-mint text-brand" : "text-gray-600 hover:bg-gray-50"
      }`}
    >
      {icon}
      <span className="flex-1 text-left">{label}</span>
      <span
        className={`text-xs rounded-full px-2 py-0.5 ${
          active ? "bg-white text-brand" : "bg-gray-100 text-gray-500"
        }`}
      >
        {count}
      </span>
    </button>
  );
}