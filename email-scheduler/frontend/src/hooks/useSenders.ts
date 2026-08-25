import { useEffect, useState } from "react";
import { api } from "../lib/api";
import type { Sender } from "../types";

export function useSenders() {
  const [senders, setSenders] = useState<Sender[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api
      .get<Sender[]>("/senders")
      .then((res) => setSenders(res.data))
      .finally(() => setLoading(false));
  }, []);

  async function addSender(email: string) {
    const res = await api.post<Sender>("/senders", { email });
    setSenders((prev) => [...prev, res.data]);
    return res.data;
  }

  return { senders, loading, addSender };
}