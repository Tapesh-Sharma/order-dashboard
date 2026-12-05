import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import KpiCard from "./components/KpiCard";
import FilterBar from "./components/FilterBar";
import TrendChart from "./components/TrendChart";
import CategoryPie from "./components/CategoryPie";
import DeliveryCard from "./components/DeliveryCard";
import DrillDownPanel from "./components/DrillDownPanel";
import OrdersTable from "./components/OrdersTable";
import OrderModal from "./components/OrderModal";
import { Async } from "./components/States";
import useApi from "./hooks/useApi";
import { money } from "./utils/format";
import { useDashboard } from "./state/DashboardContext";

const EMPTY_OPTIONS = { categories: [], statuses: [], date_min: null, date_max: null, currencies: [] };

export default function App() {
  const { state, dispatch, params } = useDashboard();

  const summary = useApi("/analytics/summary", params, { refreshKey: state.refreshKey });
  const filters = useApi("/analytics/filters", {}, { refreshKey: state.refreshKey });

  const s = summary.data;
  const k = s?.kpis;
  const options = filters.data || EMPTY_OPTIONS;
  const noData = s && k.total_orders === 0;
  const cur = state.currency;

  const toggleDrill = (cat) => dispatch({ type: "drill", value: state.drillCategory === cat ? null : cat });

  return (
    <div className="layout" id="top">
      <Sidebar />

      <div className="main">
        <Topbar currencies={options.currencies} fxSource={summary.meta?.fx_source} />

        <main className="content">
          <h1>Hi, Welcome back</h1>
          <p className="muted subtitle">Here is how your orders and deliveries are doing.</p>

          <FilterBar options={options} />

          {summary.error && !s ? (
            <div className="card"><Async error={summary.error} onRetry={summary.reload} /></div>
          ) : (
            <>
              <section className="kpis">
                <KpiCard tone="blue" icon="cart" label="Total Orders" loading={summary.loading && !s} value={k?.total_orders} hint={k && `Avg order ${money(k.avg_order_value, cur)}`} />
                <KpiCard tone="cyan" icon="rupee" label="Total Revenue" loading={summary.loading && !s} value={k && money(k.total_revenue, cur)} hint={k && summary.meta?.fx_source === "fallback" && cur !== "INR" ? "Approx. exchange rate" : undefined} />
                <KpiCard tone="yellow" icon="warn" label="Delayed Orders" loading={summary.loading && !s} value={k?.delayed_orders} hint={k && `${k.delayed_rate}% of orders`} />
                <KpiCard tone="red" icon="clock" label="Avg Delivery Days" loading={summary.loading && !s} value={k?.avg_delivery_days} hint="Across shipped orders" />
              </section>

              {summary.error && <div className="banner">Could not refresh: {summary.error} <button className="link" onClick={summary.reload}>Retry</button></div>}

              <div className="grid-main" id="trend">
                <section className="card">
                  <div className="card-head">
                    <div>
                      <h3>{state.metric === "revenue" ? "Revenue" : "Orders"} trend</h3>
                      <p className="muted">Grouped by {s?.revenue_trend.granularity || "day"}</p>
                    </div>
                    <div className="segmented" role="tablist" aria-label="Metric">
                      {[["revenue", "Revenue"], ["orders", "Orders"]].map(([id, label]) => (
                        <button key={id} role="tab" aria-selected={state.metric === id} className={state.metric === id ? "on" : ""} onClick={() => dispatch({ type: "setMetric", value: id })}>
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <Async loading={summary.loading && !s} empty={noData} height={400}>
                    {s && <TrendChart points={s.revenue_trend.points} metric={state.metric} currency={cur} granularity={s.revenue_trend.granularity} />}
                  </Async>
                </section>

                <section className="card" id="categories">
                  <div className="card-head">
                    <div>
                      <h3>Category-wise revenue</h3>
                      <p className="muted">Click a slice to drill down</p>
                    </div>
                  </div>
                  <Async loading={summary.loading && !s} empty={noData} height={320}>
                    {s && <CategoryPie data={s.category_revenue} currency={cur} selected={state.drillCategory} onSelect={toggleDrill} />}
                  </Async>
                </section>
              </div>

              {state.drillCategory && <DrillDownPanel category={state.drillCategory} key={state.drillCategory} />}

              <section className="card" id="delivery">
                <div className="card-head">
                  <div>
                    <h3>Delivery performance</h3>
                    <p className="muted">Delayed = marked "Delayed" or slower than the delay limit</p>
                  </div>
                </div>
                <Async loading={summary.loading && !s} empty={noData} height={220}>
                  {s && <DeliveryCard delivery={s.delivery} />}
                </Async>
              </section>
            </>
          )}

          <OrdersTable />
        </main>
      </div>

      {state.orderId && <OrderModal orderId={state.orderId} />}
    </div>
  );
}
