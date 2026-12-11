import type { ReactNode } from "react";

export type PulseItem = {
  label: string;
  value: ReactNode;
  hint?: string;
  /** "live" glows green, "warn" glows amber; anything else stays calm. */
  tone?: "live" | "warn" | "calm";
};

/** "Right now" panel: a few live counts, large and easy to read from across the room. */
export default function PulseCard({ title = "Right now", items }: { title?: string; items: PulseItem[] }) {
  return (
    <section className="md-now" aria-live="polite">
      <div className="md-now-head">
        <span className="md-now-dot" aria-hidden="true" />
        <h3>{title}</h3>
        <small>Updates on its own</small>
      </div>
      <div className="md-now-grid">
        {items.map((item) => (
          <div key={item.label} className={`md-now-item md-now-${item.tone ?? "calm"}`}>
            <strong className={typeof item.value === "string" && Number.isNaN(Number(item.value)) ? "md-now-word" : undefined}>{item.value}</strong>
            <span>{item.label}</span>
            {item.hint && <small>{item.hint}</small>}
          </div>
        ))}
      </div>
    </section>
  );
}
