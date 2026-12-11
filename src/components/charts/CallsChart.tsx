import { useState } from "react";
import type { CallBucket } from "./callStats";
import "./charts.css";

/** A round top for the axis: 1–5 → that number, otherwise the next 2/5/10 step. */
function niceMax(n: number) {
  if (n <= 5) return Math.max(1, n);
  const pow = 10 ** Math.floor(Math.log10(n));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * pow >= n) ?? 10;
  return step * pow;
}

/**
 * Calls over time as stacked bars: MetaMate on its own (bottom) and handed to a
 * specialist (top). Hover or focus a bar for its numbers; "Table" shows the data.
 */
export default function CallsChart({ buckets, height = 230 }: { buckets: CallBucket[]; height?: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const [asTable, setAsTable] = useState(false);
  const peak = Math.max(0, ...buckets.map((b) => b.ai + b.human));
  const top = niceMax(peak);
  const ticks = top <= 5 ? Array.from({ length: top + 1 }, (_, i) => i).filter((t) => top <= 3 || t % 2 === 0 || t === top) : [0, top / 2, top];
  const every = Math.ceil(buckets.length / 8);
  const ai = buckets.reduce((n, b) => n + b.ai, 0);
  const human = buckets.reduce((n, b) => n + b.human, 0);

  return (
    <div className="mc-chart">
      <div className="mc-chart-top">
        <div className="mc-legend">
          <span>
            <i className="mc-swatch mc-swatch-ai" /> MetaMate on its own <b>{ai}</b>
          </span>
          <span>
            <i className="mc-swatch mc-swatch-human" /> Handed to a specialist <b>{human}</b>
          </span>
        </div>
        <button type="button" className="mc-toggle" onClick={() => setAsTable((v) => !v)}>
          {asTable ? "Chart" : "Table"}
        </button>
      </div>

      {asTable ? (
        <div className="mc-table-wrap" style={{ maxHeight: height + 30 }}>
          <table className="mc-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>MetaMate on its own</th>
                <th>Handed to a specialist</th>
                <th>Total</th>
              </tr>
            </thead>
            <tbody>
              {buckets.map((b) => (
                <tr key={b.key}>
                  <td>{b.title}</td>
                  <td>{b.ai}</td>
                  <td>{b.human}</td>
                  <td>{b.ai + b.human}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="mc-plot" style={{ height }}>
          <div className="mc-grid" aria-hidden="true">
            {ticks.map((t) => (
              <div key={t} className="mc-gridline" style={{ bottom: `${(t / top) * 100}%` }}>
                <span>{t}</span>
              </div>
            ))}
          </div>
          {peak === 0 && <div className="mc-empty">No calls in this period yet</div>}
          <div className="mc-bars">
            {buckets.map((b, i) => {
              const total = b.ai + b.human;
              const edge = i < 3 ? "mc-tip-left" : i > buckets.length - 4 ? "mc-tip-right" : "";
              return (
                <div
                  key={b.key}
                  className={`mc-col ${hover === i ? "mc-col-on" : ""}`}
                  tabIndex={0}
                  aria-label={`${b.title}: ${b.ai} by MetaMate on its own, ${b.human} handed to a specialist`}
                  onMouseEnter={() => setHover(i)}
                  onMouseLeave={() => setHover(null)}
                  onFocus={() => setHover(i)}
                  onBlur={() => setHover(null)}
                >
                  <div className="mc-stack" style={{ height: `${(total / top) * 100}%` }}>
                    {b.human > 0 && <i className="mc-seg mc-seg-human" style={{ flexGrow: b.human }} />}
                    {b.ai > 0 && <i className="mc-seg mc-seg-ai" style={{ flexGrow: b.ai }} />}
                  </div>
                  <span className="mc-x">{i % every === 0 || i === buckets.length - 1 ? b.label : ""}</span>
                  {hover === i && (
                    <div className={`mc-tip ${edge}`} role="tooltip">
                      <strong>{b.title}</strong>
                      <span>
                        <i className="mc-swatch mc-swatch-ai" /> MetaMate on its own <b>{b.ai}</b>
                      </span>
                      <span>
                        <i className="mc-swatch mc-swatch-human" /> Handed to a specialist <b>{b.human}</b>
                      </span>
                      <em>{total} {total === 1 ? "call" : "calls"}</em>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
