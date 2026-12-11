import { useNavigate } from "react-router-dom";
import { Alert } from "@mui/material";
import PowerSettingsNewRounded from "@mui/icons-material/PowerSettingsNewRounded";
import HeadsetMicRounded from "@mui/icons-material/HeadsetMicRounded";
import VideoCallOutlined from "@mui/icons-material/VideoCallOutlined";
import CalendarMonthOutlined from "@mui/icons-material/CalendarMonthOutlined";
import HeadsetMicOutlined from "@mui/icons-material/HeadsetMicOutlined";
import HistoryOutlined from "@mui/icons-material/HistoryOutlined";

import { useAppSelector } from "../../store/hooks";
import { useGetIncomingCallsQuery, useGetLiveSessionsQuery, useUpdateAgentStatusMutation } from "../../store/api/liveApi";
import type { LiveSessionStatus } from "../../store/api/liveApi";
import { useGetBookingsQuery } from "../../store/api/bookingsApi";
import ActionTile from "../../components/dashboard/ActionTile";
import PulseCard from "../../components/dashboard/PulseCard";
import AgendaPanel from "../../components/dashboard/AgendaPanel";
import type { AgendaItem } from "../../components/dashboard/AgendaPanel";
import StatCard from "../../components/dashboard/StatCard";
import DemoSessionCard from "../../components/dashboard/DemoSessionCard";
import CallsChart from "../../components/charts/CallsChart";
import ChartSkeleton from "../../components/charts/ChartSkeleton";
import { bucketCalls, formatDuration, formatWhen, summarizeCalls, timeAgo, useNow } from "../../components/charts/callStats";

const SESSION_STATUSES: LiveSessionStatus[] = ["human_joined", "ended"];

export default function AgentDashboard() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const name = user?.email?.split("@")[0]?.split(/[._-]/)[0] || "Agent";
  const now = useNow();

  const { data: incoming, isError: incomingError } = useGetIncomingCallsQuery(undefined, { pollingInterval: 15000 });
  const { data: sessions, isLoading, isError } = useGetLiveSessionsQuery(SESSION_STATUSES, { pollingInterval: 20000 });
  const { data: bookings, isError: bookingsError } = useGetBookingsQuery();
  const [updateStatus, { isLoading: switching }] = useUpdateAgentStatusMutation();

  const status = user?.agentStatus ?? incoming?.agentStatus ?? "offline";
  const isReady = status === "ready";
  const waiting = incoming?.sessions ?? [];
  const upcoming = (bookings ?? [])
    .filter((b) => (b.status === "new" || b.status === "contacted") && new Date(b.preferredAt).getTime() >= now)
    .sort((a, b) => a.preferredAt.localeCompare(b.preferredAt));
  const mySessions = sessions?.filter((s) => s.humanAgentEmail?.toLowerCase() === user?.email?.toLowerCase());
  const mine = summarizeCalls(mySessions);
  const v = <T,>(value: T) => (sessions ? value : undefined);

  const agenda: AgendaItem[] = [
    ...waiting.map((s) => ({
      id: s.id,
      title: s.visitorName,
      meta: `${s.productName} · asked ${timeAgo(s.humanRequestedAt ?? s.startedAt, now)}`,
      tone: "warn" as const,
      tag: "Waiting for you",
      action: { label: "Accept", onClick: () => navigate("/escalations") },
    })),
    ...upcoming.map((b) => ({
      id: b.id,
      title: `${b.name} · ${b.productName}`,
      meta: formatWhen(b.preferredAt, now),
      tone: "upcoming" as const,
      action: { label: "Details", onClick: () => navigate("/escalations?tab=upcoming") },
    })),
  ].slice(0, 5);

  return (
    <>
      <div className="md-greeting">
        <h1>
          Welcome back, <span className="mm-grad-text">{name}</span>
        </h1>
        <p>MetaMate runs the demo. You step in when a visitor wants a person.</p>
      </div>

      {((incomingError && !incoming) || (bookingsError && !bookings) || (isError && !sessions)) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Some overview data could not be loaded. Please refresh to retry.
        </Alert>
      )}

      <div className="md-home">
        <div className="md-home-tiles">
          <ActionTile
            tone="amber"
            icon={<PowerSettingsNewRounded />}
            title={isReady ? "You're ready for calls" : "Go ready for calls"}
            subtitle={isReady ? "Tap to pause new calls" : "Get live calls for your team"}
            disabled={switching}
            onClick={() => updateStatus(isReady ? "busy" : "ready")}
          />
          <ActionTile
            icon={<HeadsetMicRounded />}
            title="Live calls"
            subtitle={waiting.length ? "Visitors are waiting for you" : "No one is waiting right now"}
            badge={waiting.length || undefined}
            onClick={() => navigate("/escalations")}
          />
        </div>

        <AgendaPanel
          title="Your queue"
          items={agenda}
          loading={!incoming && !incomingError}
          emptyText={isReady ? "All clear. A call pops up here with a sound when a visitor asks for you." : "Go ready to start receiving live calls."}
          footer={
            <button type="button" className="md-link-btn" onClick={() => navigate("/escalations")}>
              View all
            </button>
          }
        />

        <PulseCard
          items={[
            { label: "Your status", value: isReady ? "Ready" : status === "busy" ? "Busy" : "Offline", hint: isReady ? "Calls can reach you" : "Calls won't reach you", tone: isReady ? "live" : "calm" },
            { label: "Waiting", value: waiting.length, hint: "Asked for a person", tone: waiting.length ? "warn" : "calm" },
            { label: "Booked", value: upcoming.length, hint: "Demos scheduled later" },
          ]}
        />
      </div>

      <h2 className="md-section-title">Your performance</h2>
      <div className="md-stats">
        <StatCard title="My live calls" value={v(mine.withSpecialist)} icon={<VideoCallOutlined />} description="Calls you're in right now" color="#36C3E6" />
        <StatCard title="Waiting for you" icon={<HeadsetMicOutlined />} value={incoming ? waiting.length : undefined} description="Visitors asking for a person" color="#F7B500" />
        <StatCard title="Upcoming demos" icon={<CalendarMonthOutlined />} value={bookings ? upcoming.length : undefined} description="Team bookings scheduled for later" color="#7FB8FF" />
        <StatCard title="Average call" value={v(formatDuration(mine.avgSeconds))} icon={<HistoryOutlined />} description={`Across ${mine.total} calls you've taken`} color="#5EE6C5" />
      </div>

      <div className="md-grid-2">
        <section className="md-panel">
          <div className="md-section-header">
            <div>
              <h3>Your calls this week</h3>
              <p>Calls you took over from MetaMate, per day.</p>
            </div>
          </div>
          {sessions ? <CallsChart buckets={bucketCalls(mySessions, "7d", now)} /> : <ChartSkeleton />}
        </section>
        <DemoSessionCard title="My demo sessions" subtitle="Calls you joined, newest first." sessions={mySessions} loading={isLoading} error={isError && !sessions} limit={5} />
      </div>
    </>
  );
}
