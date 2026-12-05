"""All the numbers the dashboard needs. Takes a dataframe + filters, returns plain dicts."""
import pandas as pd

import config


def apply_filters(df, start=None, end=None, category=None, status=None):
    if df.empty:
        return df
    if start is not None:
        df = df[df["order_date"] >= start]
    if end is not None:
        # end date is inclusive
        df = df[df["order_date"] < end + pd.Timedelta(days=1)]
    if category:
        df = df[df["category"] == category]
    if status:
        df = df[df["shipment_status"] == status]
    return df


def _money(value, rate):
    return round(float(value) * rate, 2)


def _order_level(df):
    """one row per order (using only the lines that survived the filters)"""
    if df.empty:
        return df
    return df.groupby("order_id", as_index=False).agg(
        customer_name=("customer_name", "first"),
        order_date=("order_date", "first"),
        items=("product_id", "count"),
        total=("line_total", "sum"),
        categories=("category", lambda s: sorted(set(s))),
        shipment_status=("shipment_status", "first"),
        delivery_days=("delivery_days", "first"),
        is_delayed=("is_delayed", "first"),
    )


def _pick_freq(df, granularity):
    if granularity in ("day", "week", "month"):
        return {"day": "D", "week": "W-MON", "month": "MS"}[granularity], granularity
    span = (df["order_date"].max() - df["order_date"].min()).days
    if span <= 45:
        return "D", "day"
    if span <= 180:
        return "W-MON", "week"
    return "MS", "month"


def kpis(df, rate):
    orders = _order_level(df)
    n = len(orders)
    delayed = int(orders["is_delayed"].sum()) if n else 0
    revenue = float(df["line_total"].sum()) if not df.empty else 0.0
    days = orders["delivery_days"].dropna() if n else []
    return {
        "total_orders": n,
        "total_revenue": _money(revenue, rate),
        "delayed_orders": delayed,
        "delayed_rate": round(delayed / n * 100, 1) if n else 0,
        "avg_order_value": _money(revenue / n, rate) if n else 0,
        "avg_delivery_days": round(float(days.mean()), 1) if len(days) else 0,
    }


def revenue_trend(df, rate, granularity="auto"):
    d = df.dropna(subset=["order_date"])
    if d.empty:
        return {"granularity": "day", "points": []}

    freq, gran = _pick_freq(d, granularity)
    grouped = (
        d.set_index("order_date")
        .resample(freq)
        .agg(revenue=("line_total", "sum"), orders=("order_id", "nunique"))
    )
    points = [
        {"date": ts.strftime("%Y-%m-%d"), "revenue": _money(row.revenue, rate), "orders": int(row.orders)}
        for ts, row in grouped.iterrows()
    ]
    return {"granularity": gran, "points": points}


def category_revenue(df, rate):
    if df.empty:
        return []
    g = df.groupby("category").agg(
        revenue=("line_total", "sum"),
        units=("qty", "sum"),
        orders=("order_id", "nunique"),
    ).sort_values("revenue", ascending=False)
    total = g["revenue"].sum() or 1
    return [
        {
            "category": name,
            "revenue": _money(r.revenue, rate),
            "units": int(r.units),
            "orders": int(r.orders),
            "share": round(r.revenue / total * 100, 1),
        }
        for name, r in g.iterrows()
    ]


def delivery_performance(df):
    if df.empty:
        return {"by_status": [], "by_category": [], "on_time_rate": 0}

    orders = _order_level(df)
    by_status = orders.groupby("shipment_status").size().sort_values(ascending=False)

    per_cat = df.drop_duplicates(["order_id", "category"])
    by_cat = per_cat.groupby("category").agg(
        orders=("order_id", "nunique"),
        delayed_orders=("is_delayed", "sum"),
        avg_days=("delivery_days", "mean"),
    )
    n = len(orders)
    return {
        "on_time_rate": round((1 - orders["is_delayed"].sum() / n) * 100, 1) if n else 0,
        "by_status": [{"status": s, "orders": int(c)} for s, c in by_status.items()],
        "by_category": [
            {
                "category": c,
                "orders": int(r.orders),
                "delayed_orders": int(r.delayed_orders),
                "avg_days": None if pd.isna(r.avg_days) else round(float(r.avg_days), 1),
            }
            for c, r in by_cat.iterrows()
        ],
    }


def summary(df, rate, granularity="auto"):
    return {
        "kpis": kpis(df, rate),
        "revenue_trend": revenue_trend(df, rate, granularity),
        "category_revenue": category_revenue(df, rate),
        "delivery": delivery_performance(df),
    }


def category_products(df, name, rate):
    d = df[df["category"] == name]
    if d.empty:
        return None
    g = d.groupby(["product_id", "product_name"]).agg(
        units=("qty", "sum"),
        orders=("order_id", "nunique"),
        revenue=("line_total", "sum"),
    ).reset_index().sort_values("revenue", ascending=False)
    return {
        "category": name,
        "total_revenue": _money(d["line_total"].sum(), rate),
        "products": [
            {
                "product_id": r.product_id,
                "name": r.product_name,
                "units": int(r.units),
                "orders": int(r.orders),
                "revenue": _money(r.revenue, rate),
            }
            for r in g.itertuples()
        ],
    }


SORTABLE = {"order_date": "order_date", "total": "total", "order_id": "order_id", "delivery_days": "delivery_days"}


def orders_page(df, rate, page=1, page_size=10, sort="order_date", direction="desc"):
    orders = _order_level(df)
    if orders.empty:
        return {"items": [], "page": 1, "page_size": page_size, "total": 0, "total_pages": 1}

    col = SORTABLE.get(sort, "order_date")
    orders = orders.sort_values(col, ascending=(direction == "asc"), na_position="last")

    total = len(orders)
    page_size = max(1, min(page_size, config.MAX_PAGE_SIZE))
    total_pages = max(1, -(-total // page_size))
    page = max(1, min(page, total_pages))
    chunk = orders.iloc[(page - 1) * page_size: page * page_size]

    items = [
        {
            "order_id": r.order_id,
            "customer": r.customer_name,
            "order_date": None if pd.isna(r.order_date) else r.order_date.strftime("%Y-%m-%d"),
            "items": int(r.items),
            "categories": r.categories,
            "total": _money(r.total, rate),
            "status": r.shipment_status,
            "delivery_days": None if pd.isna(r.delivery_days) else int(r.delivery_days),
            "is_delayed": bool(r.is_delayed),
        }
        for r in chunk.itertuples()
    ]
    return {"items": items, "page": page, "page_size": page_size, "total": total, "total_pages": total_pages}


def order_detail(df, order_id, rate):
    d = df[df["order_id"] == order_id]
    if d.empty:
        return None
    first = d.iloc[0]
    return {
        "order_id": order_id,
        "customer": {"id": first["customer_id"], "name": first["customer_name"]},
        "order_date": None if pd.isna(first["order_date"]) else first["order_date"].strftime("%Y-%m-%d"),
        "status": first["shipment_status"],
        "delivery_days": None if pd.isna(first["delivery_days"]) else int(first["delivery_days"]),
        "is_delayed": bool(first["is_delayed"]),
        "total": _money(d["line_total"].sum(), rate),
        "items": [
            {
                "product_id": r.product_id,
                "name": r.product_name,
                "category": r.category,
                "qty": int(r.qty),
                "price": _money(r.price, rate),
                "line_total": _money(r.line_total, rate),
            }
            for r in d.itertuples()
        ],
    }


def filter_options(df):
    if df.empty:
        return {"categories": [], "statuses": [], "date_min": None, "date_max": None}
    dates = df["order_date"].dropna()
    return {
        "categories": sorted(df["category"].unique().tolist()),
        "statuses": sorted(df["shipment_status"].unique().tolist()),
        "date_min": None if dates.empty else dates.min().strftime("%Y-%m-%d"),
        "date_max": None if dates.empty else dates.max().strftime("%Y-%m-%d"),
    }
