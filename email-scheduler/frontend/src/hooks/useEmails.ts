import { useCallback, useEffect, useState } from "react";
import { api } from "../lib/api";
import type { ScheduledEmail } from "../types";

export function useEmails() {
  const [scheduled, setScheduled] = useState<ScheduledEmail[]>([]);
  const [sent, setSent] = useState<ScheduledEmail[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetchAll = useCallback(async (isRefresh = false) => {
    isRefresh ? setRefreshing(true) : setLoading(true);
    try {
      const [scheduledRes, sentRes] = await Promise.all([
        api.get<ScheduledEmail[]>("/emails/scheduled"),
        api.get<ScheduledEmail[]>("/emails/sent"),
      ]);
      setScheduled(scheduledRes.data);
      setSent(sentRes.data);
    } finally {
      isRefresh ? setRefreshing(false) : setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  return { scheduled, sent, loading, refreshing, refresh: () => fetchAll(true) };
}