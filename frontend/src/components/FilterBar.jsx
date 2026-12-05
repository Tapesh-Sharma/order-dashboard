import { useDashboard } from "../state/DashboardContext";

export default function FilterBar({ options }) {
  const { state, dispatch } = useDashboard();
  const f = state.filters;
  const set = (key) => (e) => dispatch({ type: "setFilter", key, value: e.target.value });
  const dirty = Object.values(f).some(Boolean);

  return (
    <section className="filters card" aria-label="Filters">
      <label>
        <span>From</span>
        <input type="date" value={f.start} min={options.date_min || undefined} max={f.end || options.date_max || undefined} onChange={set("start")} />
      </label>
      <label>
        <span>To</span>
        <input type="date" value={f.end} min={f.start || options.date_min || undefined} max={options.date_max || undefined} onChange={set("end")} />
      </label>
      <label>
        <span>Category</span>
        <select value={f.category} onChange={set("category")}>
          <option value="">All categories</option>
          {options.categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      <label>
        <span>Delivery status</span>
        <select value={f.status} onChange={set("status")}>
          <option value="">All statuses</option>
          {options.statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <button className="btn btn-ghost" disabled={!dirty} onClick={() => dispatch({ type: "resetFilters" })}>
        Reset
      </button>
    </section>
  );
}
