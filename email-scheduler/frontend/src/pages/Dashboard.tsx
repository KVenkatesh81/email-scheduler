import { useMemo, useState } from "react";
import Sidebar from "../components/layout/Sidebar";
import TopBar from "../components/layout/TopBar";
import EmailList from "../components/EmailList";
import { useEmails } from "../hooks/useEmails";

export default function Dashboard() {
  const [activeTab, setActiveTab] = useState<"scheduled" | "sent">("scheduled");
  const [search, setSearch] = useState("");
  const { scheduled, sent, loading, refreshing, refresh } = useEmails();

  const active = activeTab === "scheduled" ? scheduled : sent;

  const filtered = useMemo(() => {
    if (!search.trim()) return active;
    const q = search.toLowerCase();
    return active.filter(
      (e) => e.recipient.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q)
    );
  }, [active, search]);

  return (
    <div className="flex h-screen bg-white">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        scheduledCount={scheduled.length}
        sentCount={sent.length}
      />
      <main className="flex-1 flex flex-col min-w-0">
        <TopBar search={search} onSearchChange={setSearch} onRefresh={refresh} refreshing={refreshing} />
        <div className="flex-1 overflow-y-auto">
          <EmailList emails={filtered} loading={loading} kind={activeTab} />
        </div>
      </main>
    </div>
  );
}