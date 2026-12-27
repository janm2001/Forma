"use client";

import type {
  Connection,
  IntervalsSnapshot,
  Overview,
  Fitness,
} from "@forma/contracts";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import styles from "./sync.module.css";

export const errors = {
  missing: "Add INTERVALS_API_KEY to api/.env and restart Forma.",
  rejected: "Access denied. Check your Intervals.icu key and permissions.",
  limited: "Intervals.icu rate limit reached. Try again later.",
  unavailable: "Couldn’t read Intervals.icu. Check your connection and retry.",
  offline: "Can’t reach the local API. Restart Forma and retry.",
};

type Sections = {
  today: Extract<IntervalsSnapshot, { status: "connected" }>;
  overview: Overview;
  fitness: Fitness;
};
type Failure = Exclude<Connection["status"], "connected"> | "offline";
class SyncError extends Error {
  constructor(readonly status: Failure) {
    super(errors[status]);
  }
}
function useSection<K extends keyof Sections>(section: K, date: string) {
  return useQuery<Sections[K], SyncError>({
    queryKey: ["intervals", section, date],
    enabled: !!date,
    queryFn: async ({ signal }) => {
      const response = await fetch(`/api/sync/${section}`, {
        headers: { "X-Forma-Action": "refresh" },
        signal,
        cache: "no-store",
      }).catch(() => null);
      if (!response?.ok) throw new SyncError("offline");
      const data:
        | (Sections[K] & { status: "connected" })
        | { status: Failure } = await response.json();
      if (data.status !== "connected") throw new SyncError(data.status);
      if (data.localDate !== date) throw new SyncError("unavailable");
      return data;
    },
  });
}

const zone = "Europe/Zagreb";
function useTrainingDate() {
  const [date, setDate] = useState("");
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function update() {
      clearTimeout(timer);
      const now = new Date();
      setDate(new Intl.DateTimeFormat("sv-SE", { timeZone: zone }).format(now));
      // Recheck hourly for clock changes and at the next local midnight.
      const remaining =
        3600000 -
        now.getUTCMinutes() * 60000 -
        now.getSeconds() * 1000 -
        now.getMilliseconds();
      timer = setTimeout(update, remaining + 50);
    }
    update();
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  return date;
}

function useLiveData() {
  const date = useTrainingDate();
  const client = useQueryClient();
  const today = useSection("today", date);
  const overview = useSection("overview", date);
  const fitness = useSection("fitness", date);
  const refresh = () => client.invalidateQueries({ queryKey: ["intervals"] });
  return { date, today, overview, fitness, refresh };
}
const SyncContext = createContext<ReturnType<typeof useLiveData> | null>(null);
export function useSync() {
  const sync = useContext(SyncContext);
  if (!sync) throw new Error("Missing sync provider");
  return sync;
}

function LiveData({ children }: { children: ReactNode }) {
  return (
    <SyncContext.Provider value={useLiveData()}>
      {children}
    </SyncContext.Provider>
  );
}

export function SyncIndicator({ compact = false }: { compact?: boolean }) {
  const value = useSync();
  const { today, overview, fitness } = value;
  const queries = [today, overview, fitness];
  const pending = queries.some((q) => q.isFetching);
  const failed =
    queries.some((q) => q.isError || q.isPaused) ||
    today.data?.workouts === null ||
    today.data?.garminTraining === null;
  const [last, setLast] = useState(0);
  const updated = Math.max(...queries.map((q) => q.dataUpdatedAt));
  useEffect(() => {
    if (!pending && !failed && updated) setLast(updated);
  }, [pending, failed, updated]);
  const status = failed
    ? queries.every((q) => q.isError || q.isPaused)
      ? "Disconnected"
      : "Partial sync"
    : pending || !last
      ? "Syncing…"
      : "Synced";
  return (
    <div className={styles.sync} data-compact={compact}>
      <span role="status" data-failed={failed}>
        Intervals.icu{compact ? <br /> : " · "}
        {status}
        {last > 0 &&
          ` ${failed ? "· Last sync " : ""}${new Date(last).toLocaleTimeString("en-GB", { timeZone: zone, hour: "2-digit", minute: "2-digit" })}`}
      </span>
      <button
        type="button"
        onClick={() => void value.refresh()}
        disabled={pending}
      >
        ↻ Refresh
      </button>
    </div>
  );
}

export function SyncProvider({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60000,
            refetchInterval: 300000,
            refetchIntervalInBackground: true,
            refetchOnWindowFocus: true,
            refetchOnReconnect: "always",
            retry: false,
          },
        },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      <LiveData>{children}</LiveData>
    </QueryClientProvider>
  );
}
