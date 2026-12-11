import "./charts.css";

const BARS = [38, 62, 45, 80, 55, 30, 70, 50, 85, 40, 65, 48];

/** A shimmering stand-in while chart data loads: columns, or ranked rows with `rows`. */
export default function ChartSkeleton({ rows = false }: { rows?: boolean }) {
  if (rows) {
    return (
      <div className="mc-skel-rows" aria-label="Loading" role="status">
        {[90, 70, 55, 40].map((w) => (
          <div key={w} className="mc-skel-row">
            <span className="md-skeleton" style={{ width: "28%" }} />
            <span className="md-skeleton" style={{ width: `${w * 0.55}%` }} />
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="mc-skel-cols" aria-label="Loading" role="status">
      {BARS.map((h, i) => (
        <span key={i} className="md-skeleton" style={{ height: `${h}%`, animationDelay: `${i * 60}ms` }} />
      ))}
    </div>
  );
}
