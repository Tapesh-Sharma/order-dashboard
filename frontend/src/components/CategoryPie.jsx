import { PALETTE, money } from "../utils/format";

const SIZE = 240;
const R = 100;
const C = SIZE / 2;

const pt = (a, r) => [C + r * Math.sin(a), C - r * Math.cos(a)];

function slicePath(a0, a1) {
  const [x0, y0] = pt(a0, R);
  const [x1, y1] = pt(a1, R);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${C},${C} L${x0},${y0} A${R},${R} 0 ${large} 1 ${x1},${y1} Z`;
}

export default function CategoryPie({ data, currency, selected, onSelect }) {
  const total = data.reduce((s, d) => s + d.revenue, 0) || 1;
  let angle = 0;
  const slices = data.map((d, i) => {
    const a0 = angle;
    angle += (d.revenue / total) * Math.PI * 2;
    return { ...d, a0, a1: angle, color: PALETTE[i % PALETTE.length] };
  });

  return (
    <div className="pie">
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="pie-svg" role="img" aria-label="Revenue by category">
        {slices.length === 1 ? (
          <circle cx={C} cy={C} r={R} fill={slices[0].color} stroke="#fff" strokeWidth="2" className="slice" onClick={() => onSelect(slices[0].category)} />
        ) : (
          slices.map((s) => {
            const mid = (s.a0 + s.a1) / 2;
            const [lx, ly] = pt(mid, R * 0.62);
            const active = selected === s.category;
            const [ox, oy] = active ? [Math.sin(mid) * 8, -Math.cos(mid) * 8] : [0, 0];
            return (
              <g key={s.category} transform={`translate(${ox} ${oy})`} className="slice" onClick={() => onSelect(s.category)}>
                <path d={slicePath(s.a0, s.a1)} fill={s.color} stroke="#fff" strokeWidth="2" />
                {s.share >= 6 && (
                  <text x={lx} y={ly + 4} textAnchor="middle" className="pie-label">{s.share}%</text>
                )}
              </g>
            );
          })
        )}
      </svg>

      <ul className="legend">
        {slices.map((s) => (
          <li key={s.category}>
            <button className={selected === s.category ? "on" : ""} onClick={() => onSelect(s.category)}>
              <span className="dot" style={{ background: s.color }} />
              <span className="legend-name">{s.category}</span>
              <span className="legend-val">{money(s.revenue, currency)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
