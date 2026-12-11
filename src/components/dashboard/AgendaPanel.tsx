import type { ReactNode } from "react";
import { CircularProgress } from "@mui/material";
import EventNoteOutlined from "@mui/icons-material/EventNoteOutlined";
import ScheduleRounded from "@mui/icons-material/ScheduleRounded";

export interface AgendaItem {
  id: string;
  title: string;
  meta: string;
  /** "live" items get a pulsing marker. */
  tone?: "live" | "warn" | "upcoming";
  tag?: string;
  action?: { label: string; onClick: () => void };
}

/** "Today's demos": live calls first, then what's scheduled, each with one action. */
export default function AgendaPanel({
  title,
  items,
  loading,
  emptyText,
  footer,
}: {
  title: string;
  items: AgendaItem[];
  loading?: boolean;
  emptyText: string;
  footer?: ReactNode;
}) {
  return (
    <section className="md-agenda">
      <header>
        <h3>{title}</h3>
        {footer}
      </header>
      {loading ? (
        <div className="md-agenda-empty">
          <CircularProgress size={22} />
        </div>
      ) : !items.length ? (
        <div className="md-agenda-empty">
          <EventNoteOutlined />
          <p>{emptyText}</p>
        </div>
      ) : (
        <ul>
          {items.map((item) => (
            <li key={item.id} className={`md-agenda-item md-agenda-${item.tone ?? "upcoming"}`}>
              <div className="md-agenda-text">
                <strong>{item.title}</strong>
                <span>
                  <ScheduleRounded /> {item.meta}
                </span>
              </div>
              {item.tag && <span className="md-agenda-tag">{item.tag}</span>}
              {item.action && (
                <button type="button" className="md-agenda-btn" onClick={item.action.onClick}>
                  {item.action.label}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
