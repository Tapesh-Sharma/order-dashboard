import Icon from "./Icons";
import { Async } from "./States";
import useApi from "../hooks/useApi";
import { money } from "../utils/format";
import { useDashboard } from "../state/DashboardContext";

// shows the products inside one category (opened from the pie chart)
export default function DrillDownPanel({ category }) {
  const { state, dispatch, params } = useDashboard();
  // the category filter itself is not sent, the endpoint is already scoped by the url
  const { category: _ignored, ...rest } = params;
  const { data, loading, error, reload } = useApi(`/analytics/categories/${encodeURIComponent(category)}`, rest, { refreshKey: state.refreshKey });

  const max = data ? Math.max(...data.products.map((p) => p.revenue), 1) : 1;

  return (
    <section className="card drill">
      <div className="card-head">
        <div>
          <h3>{category} breakdown</h3>
          <p className="muted">Products in this category</p>
        </div>
        <div className="row-gap">
          {state.filters.category !== category && (
            <button className="btn btn-outline" onClick={() => dispatch({ type: "setFilter", key: "category", value: category })}>
              Filter dashboard
            </button>
          )}
          <button className="icon-btn" onClick={() => dispatch({ type: "drill", value: null })} aria-label="Close breakdown">
            <Icon name="close" />
          </button>
        </div>
      </div>

      <Async loading={loading} error={error} onRetry={reload} height={120}>
        {data && (
          <ul className="drill-list">
            {data.products.map((p) => (
              <li key={p.product_id}>
                <div className="drill-name">
                  <b>{p.name}</b>
                  <span className="muted">{p.product_id} · {p.units} units · {p.orders} order{p.orders === 1 ? "" : "s"}</span>
                </div>
                <div className="drill-bar"><span style={{ width: `${(p.revenue / max) * 100}%` }} /></div>
                <div className="drill-rev">{money(p.revenue, state.currency)}</div>
              </li>
            ))}
          </ul>
        )}
      </Async>
    </section>
  );
}
