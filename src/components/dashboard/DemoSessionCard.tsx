import { useNavigate } from "react-router-dom";
import VideoCallOutlined from "@mui/icons-material/VideoCallOutlined";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import { Alert, CircularProgress } from "@mui/material";

import type { LiveSession } from "../../store/api/liveApi";
import { timeAgo, useNow } from "../charts/callStats";

export interface DemoSession {
  id: string;
  product: string;
  prospect: string;
  status: string;
}

interface DemoSessionCardProps {
  title?: string;
  subtitle?: string;
  sessions?: LiveSession[];
  loading?: boolean;
  error?: boolean;
  limit?: number;
}

const STATUS: Record<string, { label: string; cls: string }> = {
  active: { label: "With MetaMate", cls: "md-pill-ai" },
  human_requested: { label: "Waiting for specialist", cls: "md-pill-warn" },
  human_joined: { label: "With specialist", cls: "md-pill-human" },
  ended: { label: "Ended", cls: "md-pill-ended" },
};

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("") || "?";

export default function DemoSessionCard({
  title = "Recent demo sessions",
  subtitle = "The latest live demos, newest first.",
  sessions,
  loading,
  error,
  limit = 6,
}: DemoSessionCardProps) {
  const navigate = useNavigate();
  const now = useNow();
  const rows = sessions
    ?.slice()
    .sort((a, b) => (b.startedAt ?? "").localeCompare(a.startedAt ?? ""))
    .slice(0, limit);

  return (
    <section className="md-panel">
      <div className="md-section-header">
        <div>
          <h3>{title}</h3>
          <p>{subtitle}</p>
        </div>
        <button className="md-ghost" onClick={() => navigate("/escalations?tab=past")}>
          View all <ArrowForwardRounded fontSize="small" />
        </button>
      </div>

      {loading ? (
        <div className="md-empty">
          <CircularProgress size={24} />
        </div>
      ) : error ? (
        <Alert severity="error">Could not load demo sessions. Please try again.</Alert>
      ) : !rows?.length ? (
        <div className="md-empty">
          <VideoCallOutlined sx={{ fontSize: 42, color: "var(--lime)" }} />
          <h3>No demo sessions yet</h3>
          <p>Live demos will appear here as soon as visitors start them.</p>
        </div>
      ) : (
        <ul className="md-sessions">
          {rows.map((s) => {
            const status = STATUS[s.status] ?? { label: s.status, cls: "md-pill-ended" };
            return (
              <li key={s.id} className="md-session">
                <span className="md-session-avatar">{initials(s.visitorName)}</span>
                <div className="md-session-main">
                  <strong>{s.visitorName}</strong>
                  <span>
                    {s.productName}
                    {s.humanAgentEmail ? ` · with ${s.humanAgentEmail.split("@")[0]}` : ""}
                  </span>
                </div>
                <span className={`md-pill ${status.cls}`}>{status.label}</span>
                <time className="md-session-time">{timeAgo(s.startedAt, now)}</time>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
