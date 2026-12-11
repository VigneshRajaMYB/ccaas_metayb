import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Alert, ListItemIcon, ListItemText, Menu, MenuItem } from "@mui/material";
import VideoCallRounded from "@mui/icons-material/VideoCallRounded";
import AddRounded from "@mui/icons-material/AddRounded";
import VideoCallOutlined from "@mui/icons-material/VideoCallOutlined";
import AutoAwesomeOutlined from "@mui/icons-material/AutoAwesomeOutlined";
import SupportAgentOutlined from "@mui/icons-material/SupportAgentOutlined";
import TimerOutlined from "@mui/icons-material/TimerOutlined";
import PlayCircleOutlineRounded from "@mui/icons-material/PlayCircleOutlineRounded";

import { useAppSelector } from "../../store/hooks";
import ActionTile from "../../components/dashboard/ActionTile";
import PulseCard from "../../components/dashboard/PulseCard";
import AgendaPanel from "../../components/dashboard/AgendaPanel";
import type { AgendaItem } from "../../components/dashboard/AgendaPanel";
import StatCard from "../../components/dashboard/StatCard";
import DemoSessionCard from "../../components/dashboard/DemoSessionCard";
import CallsChart from "../../components/charts/CallsChart";
import BarList from "../../components/charts/BarList";
import ChartSkeleton from "../../components/charts/ChartSkeleton";
import {
  bucketCalls,
  countBy,
  formatDuration,
  formatPercent,
  formatWhen,
  rangeStart,
  summarizeCalls,
  timeAgo,
  useNow,
} from "../../components/charts/callStats";
import { useGetProductsQuery } from "../../store/api/productsApi";
import type { Product } from "../../store/api/productsApi";
import { useGetLiveSessionsQuery } from "../../store/api/liveApi";
import type { LiveSessionStatus } from "../../store/api/liveApi";
import { useGetBookingsQuery } from "../../store/api/bookingsApi";
import { useGetAgentsQuery } from "../../store/api/agentsApi";

const SESSION_STATUSES: LiveSessionStatus[] = ["active", "human_requested", "human_joined", "ended"];
const LIVE_ORDER: Record<string, number> = { human_requested: 0, human_joined: 1, active: 2 };

const openDemo = (product: Product) =>
  window.open(`/video-meet?demo=${encodeURIComponent(product.demoToken)}`, "_blank", "noopener");

export default function AdminDashboard() {
  const navigate = useNavigate();
  const user = useAppSelector((state) => state.auth.user);
  const name = user?.email?.split("@")[0]?.split(/[._-]/)[0] || "Admin";
  const now = useNow();
  const [demoMenu, setDemoMenu] = useState<HTMLElement | null>(null);

  const { data: products, isError: productsError } = useGetProductsQuery();
  const { data: sessions, isLoading, isError } = useGetLiveSessionsQuery(SESSION_STATUSES, { pollingInterval: 15000 });
  const { data: bookings } = useGetBookingsQuery();
  const { data: agents } = useGetAgentsQuery(undefined, { pollingInterval: 30000 });

  const ready = products?.filter((p) => p.crawl?.status === "completed") ?? [];
  const today = summarizeCalls(sessions, rangeStart("24h", now));
  const live = summarizeCalls(sessions);
  const specialistsReady = agents?.filter((a) => a.agentStatus === "ready").length;
  const v = <T,>(value: T) => (sessions ? value : undefined);

  const agenda: AgendaItem[] = [
    ...(sessions ?? [])
      .filter((s) => s.status !== "ended")
      .sort((a, b) => (LIVE_ORDER[a.status] ?? 9) - (LIVE_ORDER[b.status] ?? 9))
      .map((s) => ({
        id: s.id,
        title: s.visitorName,
        meta: `${s.productName} · started ${timeAgo(s.startedAt, now)}`,
        tone: s.status === "human_requested" ? ("warn" as const) : ("live" as const),
        tag: s.status === "human_requested" ? "Wants a specialist" : s.status === "human_joined" ? "With specialist" : "With MetaMate",
        action: s.status === "human_requested" ? { label: "Open", onClick: () => navigate("/escalations") } : undefined,
      })),
    ...(bookings ?? [])
      .filter((b) => (b.status === "new" || b.status === "contacted") && new Date(b.preferredAt).getTime() >= now)
      .sort((a, b) => a.preferredAt.localeCompare(b.preferredAt))
      .map((b) => ({
        id: b.id,
        title: `${b.name} · ${b.productName}`,
        meta: formatWhen(b.preferredAt, now),
        tone: "upcoming" as const,
        action: { label: "Details", onClick: () => navigate("/escalations?tab=upcoming") },
      })),
  ].slice(0, 5);

  const startDemo = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (ready.length === 1) openDemo(ready[0]);
    else setDemoMenu(event.currentTarget);
  };

  return (
    <>
      <div className="md-greeting">
        <h1>
          Welcome back, <span className="mm-grad-text">{name}</span>
        </h1>
        <p>Here's what MetaMate is doing for your demos today.</p>
      </div>

      {((productsError && !products) || (isError && !sessions)) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Some overview data could not be loaded. Please refresh to retry.
        </Alert>
      )}

      <div className="md-home">
        <div className="md-home-tiles">
          <ActionTile
            tone="amber"
            icon={<VideoCallRounded />}
            title="Start a live demo"
            subtitle={ready.length ? `MetaMate is ready for ${ready.length} ${ready.length === 1 ? "product" : "products"}` : "Add a product first"}
            disabled={!ready.length}
            onClick={startDemo}
          />
          <ActionTile
            icon={<AddRounded />}
            title="Add product"
            subtitle="Teach MetaMate a new website"
            onClick={() => navigate("/admin/configuration/knowledge?tab=products")}
          />
        </div>

        <AgendaPanel
          title="Today's demos"
          items={agenda}
          loading={!sessions && !isError}
          emptyText="No live calls or bookings right now. Start a demo to see MetaMate in action."
          footer={
            <button type="button" className="md-link-btn" onClick={() => navigate("/escalations")}>
              View all
            </button>
          }
        />

        <PulseCard
          items={[
            { label: "Live now", value: live.live, hint: "Demos in progress", tone: live.live ? "live" : "calm" },
            { label: "Waiting", value: live.waiting, hint: "Asked for a person", tone: live.waiting ? "warn" : "calm" },
            { label: "Specialists ready", value: specialistsReady ?? "–", hint: "Can take a call" },
          ]}
        />
      </div>

      <Menu
        anchorEl={demoMenu}
        open={Boolean(demoMenu)}
        onClose={() => setDemoMenu(null)}
        slotProps={{ paper: { className: "md-demo-menu" } }}
      >
        <li className="md-demo-menu-title">Which product should MetaMate demo?</li>
        {ready.map((p) => (
          <MenuItem
            key={p.id}
            onClick={() => {
              setDemoMenu(null);
              openDemo(p);
            }}
          >
            <ListItemIcon>
              <PlayCircleOutlineRounded fontSize="small" />
            </ListItemIcon>
            <ListItemText primary={p.name} secondary={p.websiteUrl.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "")} />
          </MenuItem>
        ))}
      </Menu>

      <h2 className="md-section-title">Performance</h2>
      <div className="md-stats">
        <StatCard title="Demos · last 24 h" value={v(today.total)} icon={<VideoCallOutlined />} description={`${live.total} demos in total`} color="#36C3E6" />
        <StatCard
          title="Handled by MetaMate"
          value={v(formatPercent(today.aiShare))}
          icon={<AutoAwesomeOutlined />}
          description={`${today.aiOnly} of ${today.total} without a specialist`}
          color="#5EE6C5"
        />
        <StatCard title="Handed to specialists" value={v(today.handed)} icon={<SupportAgentOutlined />} description="Warm handovers in the last 24 h" color="#D68C27" />
        <StatCard title="Average demo length" value={v(formatDuration(today.avgSeconds))} icon={<TimerOutlined />} description="From hello to goodbye" color="#F7B500" />
      </div>

      <div className="md-grid-2">
        <section className="md-panel">
          <div className="md-section-header">
            <div>
              <h3>Demos in the last 24 hours</h3>
              <p>Per hour, by who finished the call.</p>
            </div>
          </div>
          {sessions ? <CallsChart buckets={bucketCalls(sessions, "24h", now)} /> : <ChartSkeleton />}
        </section>
        <section className="md-panel">
          <div className="md-section-header">
            <div>
              <h3>Demos by product</h3>
              <p>All demos so far.</p>
            </div>
          </div>
          {sessions ? <BarList items={countBy(sessions, (s) => s.productName)} emptyText="No demos yet" /> : <ChartSkeleton rows />}
        </section>
      </div>

      <DemoSessionCard sessions={sessions} loading={isLoading} error={isError && !sessions} />
    </>
  );
}
