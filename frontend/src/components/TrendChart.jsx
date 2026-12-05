import { useState } from "react";
import useSize from "../hooks/useSize";
import { compactNumber, money, niceMax, shortLabel } from "../utils/format";

const H = 400;
const M = { top: 16, right: 12, bottom: 34, left: 48 };

// smooth line through the points (catmull-rom -> bezier)
function smooth(pts) {
  if (pts.length < 2) return "";
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] || pts[i];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[i + 2] || p2;
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0]},${c1[1]} ${c2[0]},${c2[1]} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export default function TrendChart({ points, metric, currency, granularity }) {
  const [ref, width] = useSize();
  const [hover, setHover] = useState(null);

  const isRev = metric === "revenue";
  const color = isRev ? "#2065D1" : "#00A76F";
  const lineColor = isRev ? "#FFAB00" : "#1890FF";

  const innerW = Math.max(width - M.left - M.right, 10);
  const innerH = H - M.top - M.bottom;
  const max = niceMax(Math.max(...points.map((p) => p[metric]), 1));
  const step = innerW / Math.max(points.length, 1);
  const x = (i) => M.left + step * i + step / 2;
  const y = (v) => M.top + innerH - (v / max) * innerH;

  const coords = points.map((p, i) => [x(i), y(p[metric])]);
  const line = smooth(coords);
  const area = coords.length > 1 ? `${line} L${coords[coords.length - 1][0]},${M.top + innerH} L${coords[0][0]},${M.top + innerH} Z` : "";
  const barW = Math.max(3, Math.min(14, step * 0.4));
  const labelEvery = Math.max(1, Math.ceil(points.length / Math.max(2, Math.floor(innerW / 70))));
  const ticks = [0, 1, 2, 3, 4].map((i) => (max / 4) * i);

  const onMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const i = Math.floor((e.clientX - rect.left - M.left) / step);
    setHover(i >= 0 && i < points.length ? i : null);
  };

  const hp = hover !== null ? points[hover] : null;
  const gid = "area-" + metric;

  return (
    <div ref={ref} className="chart-box" style={{ height: H }}>
      {width > 0 && (
        <svg width={width} height={H} onMouseMove={onMove} onMouseLeave={() => setHover(null)} role="img" aria-label={`${metric} trend`}>
          <defs>
            <linearGradient id={gid} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={lineColor} stopOpacity="0.22" />
              <stop offset="100%" stopColor={lineColor} stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((t) => (
            <g key={t}>
              <line x1={M.left} x2={width - M.right} y1={y(t)} y2={y(t)} stroke="#919EAB" strokeOpacity="0.24" strokeDasharray="3 4" />
              <text x={M.left - 10} y={y(t) + 4} textAnchor="end" className="axis">{isRev ? compactNumber(t) : Math.round(t * 10) / 10}</text>
            </g>
          ))}

          {area && <path d={area} fill={`url(#${gid})`} />}
          {points.map((p, i) => {
            const h = M.top + innerH - y(p[metric]);
            return (
              <rect key={p.date} x={x(i) - barW / 2} y={y(p[metric])} width={barW} height={Math.max(h, 0)} rx={barW / 2}
                fill={color} opacity={hover === null || hover === i ? 1 : 0.45} />
            );
          })}
          {line && <path d={line} fill="none" stroke={lineColor} strokeWidth="3" strokeLinecap="round" />}
          {points.length === 1 && <circle cx={coords[0][0]} cy={coords[0][1]} r="5" fill={lineColor} />}

          {points.map((p, i) =>
            i % labelEvery === 0 ? (
              <text key={p.date} x={x(i)} y={H - 10} textAnchor="middle" className="axis">{shortLabel(p.date, granularity)}</text>
            ) : null
          )}

          {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={M.top} y2={M.top + innerH} stroke="#919EAB" strokeOpacity="0.5" />}
        </svg>
      )}

      {hp && (
        <div className="tooltip" style={{ left: Math.min(Math.max(x(hover), 80), width - 80), top: 8 }}>
          <strong>{shortLabel(hp.date, granularity)}</strong>
          <span>{money(hp.revenue, currency)}</span>
          <span>{hp.orders} order{hp.orders === 1 ? "" : "s"}</span>
        </div>
      )}
    </div>
  );
}
