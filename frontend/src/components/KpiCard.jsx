import Icon from "./Icons";
import { Skeleton } from "./States";

export default function KpiCard({ tone, icon, value, label, hint, loading }) {
  return (
    <div className={"kpi kpi-" + tone}>
      <div className="kpi-icon">
        <Icon name={icon} size={26} />
      </div>
      {loading ? (
        <Skeleton height={38} style={{ width: 120, margin: "10px auto 6px", opacity: 0.5 }} />
      ) : (
        <div className="kpi-value">{value}</div>
      )}
      <div className="kpi-label">{label}</div>
      {hint && !loading && <div className="kpi-hint">{hint}</div>}
    </div>
  );
}
