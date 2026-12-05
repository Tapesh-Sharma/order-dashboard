"""Cleaning, flattening and joining. Everything here is pure (no flask, no globals)."""
import pandas as pd

ORDER_COLS = ["order_id", "customer_id", "customer_name", "product_id", "qty", "price", "order_date"]
SHIPMENT_COLS = ["shipment_id", "order_id", "delivery_days", "status"]
PRODUCT_COLS = ["product_id", "product_name", "category"]


def to_number(value):
    """'1,200' -> 1200.0, junk / negative -> None"""
    if value is None or value == "":
        return None
    try:
        n = float(str(value).replace(",", "").strip())
    except ValueError:
        return None
    if n != n or n < 0:  # nan or negative
        return None
    return n


def flatten_orders(orders):
    """nested orders -> one row per order item"""
    rows, warnings = [], []

    for o in orders:
        if not isinstance(o, dict):
            warnings.append("skipped an order that is not an object")
            continue

        oid = str(o.get("order_id") or "").strip()
        if not oid:
            warnings.append("skipped an order with no order_id")
            continue

        cust = o.get("customer") or {}
        items = o.get("items") or []
        if not items:
            warnings.append(f"order {oid} has no items")
            continue

        date = pd.to_datetime(o.get("order_date"), errors="coerce")
        if pd.isna(date):
            warnings.append(f"order {oid} has a missing/invalid order_date")

        for it in items:
            qty = to_number(it.get("qty"))
            price = to_number(it.get("price"))
            pid = str(it.get("product_id") or "").strip()
            if not pid or qty is None or price is None:
                warnings.append(f"order {oid}: skipped an item with bad product_id/qty/price")
                continue
            rows.append({
                "order_id": oid,
                "customer_id": str(cust.get("id") or "").strip(),
                "customer_name": str(cust.get("name") or "Unknown").strip(),
                "product_id": pid,
                "qty": qty,
                "price": price,
                "order_date": date,
            })

    df = pd.DataFrame(rows, columns=ORDER_COLS)
    df["order_date"] = pd.to_datetime(df["order_date"])
    return df, warnings


def build_shipments(rows):
    warnings = []
    clean = []
    for r in rows:
        oid = str(r.get("order_id") or "").strip()
        if not oid:
            warnings.append("skipped a shipment with no order_id")
            continue
        days = to_number(r.get("delivery_days"))
        if days is None:
            warnings.append(f"shipment for order {oid} has no valid delivery_days")
        clean.append({
            "shipment_id": r.get("shipment_id", ""),
            "order_id": oid,
            "delivery_days": days,
            "status": (r.get("status") or "").strip().title() or "Unknown",
        })
    df = pd.DataFrame(clean, columns=SHIPMENT_COLS)
    df["delivery_days"] = pd.to_numeric(df["delivery_days"])
    return df, warnings


def build_products(rows):
    warnings = []
    clean = []
    for r in rows:
        # csv header is ProductID / ProductName / Category
        pid = str(r.get("ProductID") or r.get("product_id") or "").strip()
        if not pid:
            warnings.append("skipped a product with no id")
            continue
        clean.append({
            "product_id": pid,
            "product_name": (r.get("ProductName") or r.get("product_name") or pid).strip(),
            "category": (r.get("Category") or r.get("category") or "").strip() or "Uncategorized",
        })
    return pd.DataFrame(clean, columns=PRODUCT_COLS), warnings


def build_dataset(orders, shipments, products, delay_days):
    """join the three tables and add the derived columns"""
    df = orders.merge(products, on="product_id", how="left")

    ship = shipments.drop_duplicates("order_id", keep="last")
    ship = ship[["order_id", "shipment_id", "delivery_days", "status"]]
    ship = ship.rename(columns={"status": "shipment_status"})
    df = df.merge(ship, on="order_id", how="left")

    # products / shipments that did not match
    df["product_name"] = df["product_name"].fillna(df["product_id"])
    df["category"] = df["category"].fillna("Uncategorized")
    df["shipment_status"] = df["shipment_status"].fillna("No Shipment")

    df["line_total"] = df["qty"] * df["price"]
    df["order_total"] = df.groupby("order_id")["line_total"].transform("sum")
    df["is_delayed"] = (df["shipment_status"] == "Delayed") | (df["delivery_days"] > delay_days)
    return df
