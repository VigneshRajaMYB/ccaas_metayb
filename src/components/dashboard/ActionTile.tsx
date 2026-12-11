import type { ReactNode } from "react";

/** A big, bold home action (amber = the main thing to do, teal = the next). */
export default function ActionTile({
  icon,
  title,
  subtitle,
  tone = "teal",
  onClick,
  disabled,
  badge,
}: {
  icon: ReactNode;
  title: string;
  subtitle?: string;
  tone?: "amber" | "teal";
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  disabled?: boolean;
  badge?: ReactNode;
}) {
  return (
    <button type="button" className={`md-tile md-tile-${tone}`} onClick={onClick} disabled={disabled}>
      <span className="md-tile-icon">{icon}</span>
      <span className="md-tile-text">
        <strong>{title}</strong>
        {subtitle && <small>{subtitle}</small>}
      </span>
      {badge != null && <span className="md-tile-badge">{badge}</span>}
    </button>
  );
}
