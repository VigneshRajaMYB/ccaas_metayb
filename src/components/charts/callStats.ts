import { useEffect, useState } from "react";
import type { LiveSession } from "../../store/api/liveApi";

export type CallRange = "24h" | "7d" | "30d";

export interface CallBucket {
  key: string;
  label: string;
  /** Full label for tooltips and the table view. */
  title: string;
  ai: number;
  human: number;
}

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** The current time, refreshed every `everyMs` (keeps render pure). */
export function useNow(everyMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(timer);
  }, [everyMs]);
  return now;
}

export const handedOver = (s: LiveSession) => Boolean(s.humanJoinedAt);

export const rangeStart = (range: CallRange, now: number) =>
  now - (range === "24h" ? DAY : range === "7d" ? 7 * DAY : 30 * DAY);

/** Calls per hour (24h) or per day (7d/30d), split into MetaMate-only and handed to a specialist. */
export function bucketCalls(sessions: LiveSession[] | undefined, range: CallRange, now: number): CallBucket[] {
  const hourly = range === "24h";
  const step = hourly ? HOUR : DAY;
  const count = hourly ? 24 : range === "7d" ? 7 : 30;
  const end = new Date(now);
  if (hourly) end.setMinutes(0, 0, 0);
  else end.setHours(0, 0, 0, 0);
  const first = end.getTime() - (count - 1) * step;

  const buckets: CallBucket[] = Array.from({ length: count }, (_, i) => {
    const d = new Date(first + i * step);
    return {
      key: d.toISOString(),
      label: hourly
        ? d.toLocaleTimeString([], { hour: "numeric" }).replace(/\s/g, "").toLowerCase()
        : d.toLocaleDateString([], { day: "numeric", month: "short" }),
      title: hourly
        ? `${d.toLocaleDateString([], { weekday: "short" })} ${d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`
        : d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" }),
      ai: 0,
      human: 0,
    };
  });

  for (const s of sessions ?? []) {
    if (!s.startedAt) continue;
    const i = Math.floor((new Date(s.startedAt).getTime() - first) / step);
    if (i < 0 || i >= count) continue;
    if (handedOver(s)) buckets[i].human += 1;
    else buckets[i].ai += 1;
  }
  return buckets;
}

export interface CallSummary {
  total: number;
  live: number;
  waiting: number;
  withSpecialist: number;
  handed: number;
  aiOnly: number;
  /** Share of calls MetaMate handled without a specialist (0..1), or null with no calls. */
  aiShare: number | null;
  avgSeconds: number | null;
}

export function summarizeCalls(sessions: LiveSession[] | undefined, since = 0): CallSummary {
  const list = (sessions ?? []).filter((s) => !s.startedAt || new Date(s.startedAt).getTime() >= since);
  const handed = list.filter(handedOver).length;
  const durations = list
    .filter((s) => s.startedAt && s.endedAt)
    .map((s) => (new Date(s.endedAt!).getTime() - new Date(s.startedAt!).getTime()) / 1000)
    .filter((n) => n > 0 && n < 4 * 3600);
  return {
    total: list.length,
    live: list.filter((s) => s.status !== "ended").length,
    waiting: list.filter((s) => s.status === "human_requested").length,
    withSpecialist: list.filter((s) => s.status === "human_joined").length,
    handed,
    aiOnly: list.length - handed,
    aiShare: list.length ? (list.length - handed) / list.length : null,
    avgSeconds: durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
  };
}

export function countBy<T>(items: T[], key: (item: T) => string | null | undefined) {
  const map = new Map<string, number>();
  for (const item of items) {
    const k = key(item) || "Unassigned";
    map.set(k, (map.get(k) ?? 0) + 1);
  }
  return [...map.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

export const formatDuration = (seconds: number | null) => {
  if (seconds == null) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m ? `${m}m ${String(s).padStart(2, "0")}s` : `${s}s`;
};

export const formatPercent = (share: number | null) => (share == null ? "—" : `${Math.round(share * 100)}%`);

export function timeAgo(iso: string | null, now: number) {
  if (!iso) return "";
  const mins = Math.round((now - new Date(iso).getTime()) / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(iso).toLocaleDateString([], { day: "numeric", month: "short" });
}

/** "Today, 3:00 PM", "Tomorrow, 9:30 AM" or "Fri 12 Dec, 3:00 PM". */
export function formatWhen(iso: string, now: number) {
  const d = new Date(iso);
  const day = new Date(now);
  day.setHours(0, 0, 0, 0);
  const diff = Math.floor((d.getTime() - day.getTime()) / 86_400_000);
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (diff === 0) return `Today, ${time}`;
  if (diff === 1) return `Tomorrow, ${time}`;
  return `${d.toLocaleDateString([], { weekday: "short", day: "numeric", month: "short" })}, ${time}`;
}
