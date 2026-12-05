const STATUS_COLOR = { Delivered: "#00A76F", Delayed: "#FF5630", "No Shipment": "#C4CDD5" };

export default function DeliveryCard({ delivery }) {
  const total = delivery.by_status.reduce((s, d) => s + d.orders, 0) || 1;

  return (
    <div className="delivery">
      <div className="delivery-top">
        <div>
          <div className="big">{delivery.on_time_rate}%</div>
          <div className="muted">on-time orders</div>
        </div>
      </div>

      <div className="stack" role="img" aria-label="Orders by delivery status">
        {delivery.by_status.map((s) => (
          <span key={s.status} style={{ width: `${(s.orders / total) * 100}%`, background: STATUS_COLOR[s.status] || "#919EAB" }} title={`${s.status}: ${s.orders}`} />
        ))}
      </div>
      <div className="stack-legend">
        {delivery.by_status.map((s) => (
          <span key={s.status}>
            <i className="dot" style={{ background: STATUS_COLOR[s.status] || "#919EAB" }} />
            {s.status} <b>{s.orders}</b>
          </span>
        ))}
      </div>

      <h4 className="sub">By category</h4>
      <ul className="cat-rows">
        {delivery.by_category.map((c) => {
          const delayedPct = c.orders ? (c.delayed_orders / c.orders) * 100 : 0;
          return (
            <li key={c.category}>
              <div className="cat-row-head">
                <span>{c.category}</span>
                <span className="muted">{c.avg_days ?? "-"} days avg</span>
              </div>
              <div className="track">
                <span className="ok" style={{ width: `${100 - delayedPct}%` }} />
                <span className="bad" style={{ width: `${delayedPct}%` }} />
              </div>
              <div className="cat-row-foot muted">{c.delayed_orders} of {c.orders} delayed</div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
