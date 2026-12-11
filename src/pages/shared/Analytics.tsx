import { useState } from "react";
import { Alert, IconButton, MenuItem, Select, Tooltip } from "@mui/material";
import VideoCallOutlined from "@mui/icons-material/VideoCallOutlined";
import AutoAwesomeOutlined from "@mui/icons-material/AutoAwesomeOutlined";
import QuestionAnswerOutlined from "@mui/icons-material/QuestionAnswerOutlined";
import TimerOutlined from "@mui/icons-material/TimerOutlined";
import HelpOutlineRounded from "@mui/icons-material/HelpOutlineRounded";
import VisibilityOutlined from "@mui/icons-material/VisibilityOutlined";

import StatCard from "../../components/dashboard/StatCard";
import CallsChart from "../../components/charts/CallsChart";
import BarList from "../../components/charts/BarList";
import ChartSkeleton from "../../components/charts/ChartSkeleton";
import CallDrilldownDialog from "../../components/analytics/CallDrilldownDialog";
import {
  bucketCalls,
  countBy,
  formatDuration,
  formatPercent,
  formatWhen,
  handedOver,
  rangeStart,
  summarizeCalls,
  timeAgo,
  useNow,
} from "../../components/charts/callStats";
import type { CallRange } from "../../components/charts/callStats";
import { useGetLiveSessionsQuery } from "../../store/api/liveApi";
import type { LiveSessionStatus } from "../../store/api/liveApi";
import { useGetAnalyticsCallsQuery, useGetAnalyticsSummaryQuery } from "../../store/api/analyticsApi";
import type { CallAnalytics, QuestionChannel } from "../../store/api/analyticsApi";

const SESSION_STATUSES: LiveSessionStatus[] = ["active", "human_requested", "human_joined", "ended"];
const RANGES: { id: CallRange; label: string }[] = [
  { id: "24h", label: "24 hours" },
  { id: "7d", label: "7 days" },
  { id: "30d", label: "30 days" },
];
const CATEGORY_LABELS: Record<string, string> = {
  general: "General questions",
  escalation: "Asked for a person",
  definition: "What is…",
  how_to: "How do I…",
  pricing: "Pricing",
  comparison: "Comparisons",
  troubleshooting: "Troubleshooting",
};

const CHANNEL_LABELS: Record<string, string> = {
  live_call: "Live call",
  website_chat: "Website chat",
  api: "API",
};
const CHANNEL_FILTERS: { value: QuestionChannel | "all"; label: string }[] = [
  { value: "all", label: "All channels" },
  { value: "live_call", label: "Live call" },
  { value: "website_chat", label: "Website chat" },
  { value: "api", label: "API" },
];
const CALL_STATUS: Record<string, { label: string; pill: string }> = {
  active: { label: "With MetaMate", pill: "md-pill-ai" },
  human_requested: { label: "Waiting", pill: "md-pill-warn" },
  human_joined: { label: "With specialist", pill: "md-pill-human" },
  ended: { label: "Ended", pill: "md-pill-ended" },
};

export default function Analytics() {
  const [range, setRange] = useState<CallRange>("24h");
  const [channel, setChannel] = useState<QuestionChannel | "all">("all");
  const [selectedCall, setSelectedCall] = useState<CallAnalytics | null>(null);
  const now = useNow();
  // Rounded to the minute so the analytics query isn't refetched every render.
  const from = new Date(Math.floor(rangeStart(range, now) / 60_000) * 60_000).toISOString();

  const { data: sessions, isLoading, isError } = useGetLiveSessionsQuery(SESSION_STATUSES, { pollingInterval: 20000 });
  const { data: questions, isError: questionsError } = useGetAnalyticsSummaryQuery(
    channel === "all" ? { from } : { from, channel },
    { pollingInterval: 30000 },
  );
  const { data: callRows, isLoading: callsLoading, isError: callsError } = useGetAnalyticsCallsQuery({ from }, { pollingInterval: 30000 });

  const since = rangeStart(range, now);
  const inRange = (sessions ?? []).filter((s) => s.startedAt && new Date(s.startedAt).getTime() >= since);
  const calls = summarizeCalls(inRange);
  const byProduct = countBy(inRange, (s) => s.productName);
  const byDepartment = countBy(inRange.filter(handedOver), (s) => s.departmentName ?? "Any team");
  const topics = (questions?.byCategory ?? []).map((c) => ({
    label: CATEGORY_LABELS[c.category] ?? c.category.replaceAll("_", " "),
    value: c.count,
    note: c.unanswered ? `${c.unanswered} not answered` : "All answered",
  }));
  const channels = (questions?.byChannel ?? []).map((c) => ({
    label: CHANNEL_LABELS[c.channel] ?? c.channel.replaceAll("_", " "),
    value: c.count,
    note: c.unanswered ? `${c.unanswered} not answered` : "All answered",
  }));
  const aiPct = calls.aiShare == null ? 0 : Math.round(calls.aiShare * 100);

  return (
    <>
      <div className="md-heading md-heading-row">
        <div>
          <div className="md-eyebrow">INSIGHTS</div>
          <h1>Analytics</h1>
          <p>How your live demos are going, and what visitors ask MetaMate.</p>
        </div>
        <div className="md-filters">
          <Select
            size="small"
            value={channel}
            onChange={(e) => setChannel(e.target.value as QuestionChannel | "all")}
            className="md-filter-select"
            inputProps={{ "aria-label": "Question channel" }}
          >
            {CHANNEL_FILTERS.map((option) => (
              <MenuItem key={option.value} value={option.value}>
                {option.label}
              </MenuItem>
            ))}
          </Select>
          <div className="md-segmented" role="group" aria-label="Time range">
            {RANGES.map((r) => (
              <button key={r.id} type="button" className={range === r.id ? "md-seg-on" : ""} onClick={() => setRange(r.id)}>
                {r.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {((isError && !sessions) || (questionsError && !questions)) && (
        <Alert severity="error" sx={{ mb: 2 }}>
          Some analytics could not be loaded. Please refresh to retry.
        </Alert>
      )}

      <div className="md-stats">
        <StatCard title="Live demos" value={sessions ? calls.total : undefined} icon={<VideoCallOutlined />} description="Started in this period" color="#5CC8FF" />
        <StatCard
          title="Handled by MetaMate"
          value={sessions ? formatPercent(calls.aiShare) : undefined}
          icon={<AutoAwesomeOutlined />}
          description={`${calls.handed} handed to a specialist`}
          color="#36c3e6"
        />
        <StatCard
          title="Questions answered"
          value={questions ? formatPercent(questions.answerRate) : undefined}
          icon={<QuestionAnswerOutlined />}
          description={questions ? `${questions.answered} of ${questions.total} from the knowledge base` : "Loading…"}
          color="#7FB8FF"
        />
        <StatCard title="Average demo length" value={sessions ? formatDuration(calls.avgSeconds) : undefined} icon={<TimerOutlined />} description="From hello to goodbye" color="#5EE6C5" />
      </div>

      <div className="md-grid-2 md-grid-wide">
        <section className="md-panel">
          <div className="md-section-header">
            <div>
              <h3>Live demos over time</h3>
              <p>{range === "24h" ? "Per hour" : "Per day"}, by who finished the call.</p>
            </div>
          </div>
          {isLoading ? (
            <ChartSkeleton />
          ) : (
            <CallsChart buckets={bucketCalls(sessions, range, now)} height={250} />
          )}
        </section>

        <section className="md-panel md-split-card">
          <div className="md-section-header">
            <div>
              <h3>Who finished the demo</h3>
              <p>Share of demos in this period.</p>
            </div>
          </div>
          <div className="md-split-hero">
            <strong>{calls.total ? `${aiPct}%` : "—"}</strong>
            <span>finished by MetaMate on its own</span>
          </div>
          <div className="md-split-bar" aria-hidden="true">
            {calls.aiOnly > 0 && <i className="mc-seg-ai" style={{ flexGrow: calls.aiOnly }} />}
            {calls.handed > 0 && <i className="mc-seg-human" style={{ flexGrow: calls.handed }} />}
          </div>
          <ul className="md-split-legend">
            <li>
              <i className="mc-swatch mc-swatch-ai" /> MetaMate on its own <b>{calls.aiOnly}</b>
            </li>
            <li>
              <i className="mc-swatch mc-swatch-human" /> Handed to a specialist <b>{calls.handed}</b>
            </li>
          </ul>
          <div className="md-split-sub">
            <h4>Handovers by team</h4>
            <BarList items={byDepartment} emptyText="No handovers in this period" limit={4} />
          </div>
        </section>
      </div>

      <div className="md-grid-2">
        <section className="md-panel">
          <div className="md-section-header">
            <div>
              <h3>What visitors ask</h3>
              <p>Questions MetaMate heard, by topic.</p>
            </div>
          </div>
          {questions ? <BarList items={topics} emptyText="No questions in this period" /> : <ChartSkeleton rows />}
          <div className="md-split-sub">
            <h4>By channel</h4>
            {questions ? <BarList items={channels} emptyText="No questions in this period" limit={3} /> : <ChartSkeleton rows />}
          </div>
        </section>

        <section className="md-panel">
          <div className="md-section-header">
            <div>
              <h3>Questions to teach MetaMate</h3>
              <p>It couldn't answer these well. Add them to the knowledge base.</p>
            </div>
            {questions && <span className="md-pill md-pill-warn">{questions.needsReview} to review</span>}
          </div>
          {!questions?.recentNeedsReview.length ? (
            <div className="mc-barlist-empty">Nothing to review. MetaMate answered everything.</div>
          ) : (
            <ul className="md-questions">
              {questions.recentNeedsReview.slice(0, 6).map((q) => (
                <li key={q.id}>
                  <HelpOutlineRounded fontSize="small" />
                  <div>
                    <p>“{q.question}”</p>
                    <span>
                      {CATEGORY_LABELS[q.category] ?? q.category} · {timeAgo(q.createdAt, now)}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="md-panel">
        <div className="md-section-header">
          <div>
            <h3>Demos by product</h3>
            <p>Which products visitors explore most in this period.</p>
          </div>
        </div>
        {sessions ? <BarList items={byProduct} emptyText="No demos in this period" limit={8} /> : <ChartSkeleton rows />}
      </section>

      <section className="md-panel">
        <div className="md-section-header">
          <div>
            <h3>Live call drill-down</h3>
            <p>Every live call in this period, with its own question-and-answer transcript.</p>
          </div>
        </div>
        {callsError && !callRows ? (
          <div className="mc-barlist-empty">Could not load live calls. Please refresh to retry.</div>
        ) : callsLoading ? (
          <ChartSkeleton rows />
        ) : !callRows?.length ? (
          <div className="mc-barlist-empty">No live calls with recorded questions in this period.</div>
        ) : (
          <div className="md-table-wrap">
            <table className="md-table md-drill-table">
              <thead>
                <tr>
                  <th>Visitor</th>
                  <th>Product</th>
                  <th>Started</th>
                  <th>Questions</th>
                  <th>Needs review</th>
                  <th>Status</th>
                  <th className="md-th-actions">Transcript</th>
                </tr>
              </thead>
              <tbody>
                {callRows.map((call) => {
                  const status = CALL_STATUS[call.status ?? "ended"] ?? CALL_STATUS.ended;
                  return (
                    <tr key={call.liveSessionId}>
                      <td>
                        <strong>{call.visitorName ?? "Visitor"}</strong>
                        {call.visitorEmail && <small>{call.visitorEmail}</small>}
                      </td>
                      <td>{call.productName ?? "—"}</td>
                      <td>{call.startedAt ? formatWhen(call.startedAt, now) : "—"}</td>
                      <td>{call.questionCount}</td>
                      <td>{call.needsReview ? <span className="md-pill md-pill-warn">{call.needsReview}</span> : "0"}</td>
                      <td>
                        <span className={`md-pill ${status.pill}`}>{status.label}</span>
                      </td>
                      <td className="md-table-actions">
                        <Tooltip title="View transcript">
                          <IconButton onClick={() => setSelectedCall(call)} aria-label={`View transcript for ${call.visitorName ?? "visitor"}`}>
                            <VisibilityOutlined />
                          </IconButton>
                        </Tooltip>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <CallDrilldownDialog call={selectedCall} onClose={() => setSelectedCall(null)} />
    </>
  );
}
