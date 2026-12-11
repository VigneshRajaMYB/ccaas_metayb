import "./charts.css";

export interface BarItem {
  label: string;
  value: number;
  /** Optional line under the label, e.g. "3 unanswered". */
  note?: string;
}

/** Ranked horizontal bars (one hue): the label, a bar to scale, and the value with its share. */
export default function BarList({
  items,
  emptyText = "Nothing to show yet",
  limit = 6,
}: {
  items: BarItem[];
  emptyText?: string;
  limit?: number;
}) {
  if (!items.length) return <div className="mc-barlist-empty">{emptyText}</div>;
  const shown = items.slice(0, limit);
  const max = Math.max(...shown.map((i) => i.value), 1);
  const total = items.reduce((n, i) => n + i.value, 0);
  return (
    <ul className="mc-barlist">
      {shown.map((item) => (
        <li key={item.label} title={`${item.label}: ${item.value} (${Math.round((item.value / total) * 100)}%)`}>
          <div className="mc-barlist-label">
            <span>{item.label}</span>
            {item.note && <small>{item.note}</small>}
          </div>
          <div className="mc-barlist-track">
            <i style={{ width: `${Math.max((item.value / max) * 100, 2)}%` }} />
          </div>
          <div className="mc-barlist-value">
            <b>{item.value}</b>
            <small>{Math.round((item.value / total) * 100)}%</small>
          </div>
        </li>
      ))}
    </ul>
  );
}
