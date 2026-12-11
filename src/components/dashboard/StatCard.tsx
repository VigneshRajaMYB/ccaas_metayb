import type { ReactNode } from "react";
import "../charts/charts.css";

interface StatCardProps {
  title: string;
  value?: string | number;
  icon: ReactNode;
  description: string;
  color?: string;
}

/** `value` undefined = still loading (a shimmer stands in). */
export default function StatCard({ title, value, icon, description, color = "#36c3e6" }: StatCardProps) {
  return (
    <article className="md-stat-card" style={{ "--accent": color } as React.CSSProperties}>
      <div className="md-stat-top">
        <div className="md-stat-title">{title}</div>
        <div className="md-stat-icon">{icon}</div>
      </div>
      <div className="md-stat-value">{value ?? <span className="md-skeleton md-skeleton-value" />}</div>
      <div className="md-stat-description">{value === undefined ? <span className="md-skeleton md-skeleton-line" /> : description}</div>
    </article>
  );
}
