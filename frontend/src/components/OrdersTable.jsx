import Icon from "./Icons";
import { Async } from "./States";
import useApi from "../hooks/useApi";
import { formatDate, money, statusTone } from "../utils/format";
import { useDashboard } from "../state/DashboardContext";

const PAGE_SIZE = 8;

function SortHead({ id, children, className }) {
  const { state, dispatch } = useDashboard();
  const on = state.sort === id;
  return (
    <th className={className}>
      <button className="th-btn" onClick={() => dispatch({ type: "setSort", value: id })}>
        {children}
        {on && <Icon name={state.dir === "asc" ? "sortUp" : "sortDown"} size={14} />}
      </button>
    </th>
  );
}

export default function OrdersTable() {
  const { state, dispatch, params } = useDashboard();
  const q = { ...params, page: state.page, page_size: PAGE_SIZE, sort: state.sort, dir: state.dir };
  const { data, loading, error, reload } = useApi("/analytics/orders", q, { refreshKey: state.refreshKey });

  return (
    <section className="card" id="orders">
      <div className="card-head">
        <div>
          <h3>Orders</h3>
          <p className="muted">{data ? `${data.total} order${data.total === 1 ? "" : "s"} match the filters` : "Click a row to see its items"}</p>
        </div>
      </div>

      <Async loading={loading && !data} error={error} onRetry={reload} empty={data && data.total === 0} height={260}>
        {data && (
          <>
            <div className={"table-wrap" + (loading ? " dim" : "")}>
              <table>
                <thead>
                  <tr>
                    <SortHead id="order_id">Order</SortHead>
                    <th>Customer</th>
                    <SortHead id="order_date">Date</SortHead>
                    <th>Categories</th>
                    <th className="num">Items</th>
                    <SortHead id="total" className="num">Total</SortHead>
                    <th>Status</th>
                    <SortHead id="delivery_days" className="num">Days</SortHead>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((o) => (
                    <tr key={o.order_id} className="clickable" onClick={() => dispatch({ type: "openOrder", value: o.order_id })}>
                      <td><b>#{o.order_id}</b></td>
                      <td>{o.customer}</td>
                      <td>{formatDate(o.order_date)}</td>
                      <td>{o.categories.join(", ")}</td>
                      <td className="num">{o.items}</td>
                      <td className="num">{money(o.total, state.currency)}</td>
                      <td><span className={"chip chip-" + statusTone(o.status)}>{o.status}</span></td>
                      <td className="num">{o.delivery_days ?? "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pager">
              <span className="muted">Page {data.page} of {data.total_pages}</span>
              <div className="row-gap">
                <button className="icon-btn bordered" disabled={data.page <= 1} onClick={() => dispatch({ type: "setPage", value: data.page - 1 })} aria-label="Previous page">
                  <Icon name="chevL" size={18} />
                </button>
                <button className="icon-btn bordered" disabled={data.page >= data.total_pages} onClick={() => dispatch({ type: "setPage", value: data.page + 1 })} aria-label="Next page">
                  <Icon name="chevR" size={18} />
                </button>
              </div>
            </div>
          </>
        )}
      </Async>
    </section>
  );
}
