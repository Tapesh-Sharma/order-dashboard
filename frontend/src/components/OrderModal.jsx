import Icon from "./Icons";
import { Async } from "./States";
import useApi from "../hooks/useApi";
import { formatDate, money, statusTone } from "../utils/format";
import { useDashboard } from "../state/DashboardContext";

export default function OrderModal({ orderId }) {
  const { state, dispatch } = useDashboard();
  const close = () => dispatch({ type: "openOrder", value: null });
  const { data, loading, error, reload } = useApi(`/analytics/orders/${encodeURIComponent(orderId)}`, { currency: state.currency });

  return (
    <div className="modal-wrap" onClick={close}>
      <div className="modal wide" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={`Order ${orderId}`}>
        <div className="modal-head">
          <h3>Order #{orderId}</h3>
          <button className="icon-btn" onClick={close} aria-label="Close"><Icon name="close" /></button>
        </div>

        <Async loading={loading} error={error} onRetry={reload} height={160}>
          {data && (
            <>
              <div className="order-meta">
                <div><span className="muted">Customer</span><b>{data.customer.name}</b></div>
                <div><span className="muted">Date</span><b>{formatDate(data.order_date)}</b></div>
                <div>
                  <span className="muted">Delivery</span>
                  <b><span className={"chip chip-" + statusTone(data.status)}>{data.status}</span> {data.delivery_days !== null && `${data.delivery_days} days`}</b>
                </div>
                <div><span className="muted">Total</span><b>{money(data.total, state.currency)}</b></div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Product</th><th>Category</th><th className="num">Qty</th><th className="num">Price</th><th className="num">Total</th></tr>
                  </thead>
                  <tbody>
                    {data.items.map((it) => (
                      <tr key={it.product_id}>
                        <td>{it.name}</td>
                        <td>{it.category}</td>
                        <td className="num">{it.qty}</td>
                        <td className="num">{money(it.price, state.currency)}</td>
                        <td className="num">{money(it.line_total, state.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </Async>
      </div>
    </div>
  );
}
