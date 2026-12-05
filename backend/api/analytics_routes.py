import pandas as pd
from flask import Blueprint, request, current_app

import analytics
import config
import currency
from api.responses import ok, fail

bp = Blueprint("analytics", __name__, url_prefix="/analytics")


class BadParam(ValueError):
    pass


def _date_arg(name):
    raw = request.args.get(name)
    if not raw:
        return None
    parsed = pd.to_datetime(raw, errors="coerce")
    if pd.isna(parsed):
        raise BadParam(f"'{name}' must be a date like 2024-01-31")
    return parsed


def _int_arg(name, default):
    raw = request.args.get(name)
    if raw is None or raw == "":
        return default
    try:
        return int(raw)
    except ValueError:
        raise BadParam(f"'{name}' must be a number")


def _filtered(use_category=True):
    """dataframe after applying the common filters from the query string"""
    store = current_app.config["STORE"]
    df = store.snapshot()
    start, end = _date_arg("start"), _date_arg("end")
    if start is not None and end is not None and start > end:
        raise BadParam("'start' is after 'end'")
    return analytics.apply_filters(
        df,
        start=start,
        end=end,
        category=(request.args.get("category") or None) if use_category else None,
        status=request.args.get("status") or None,
    )


def _fx():
    return currency.get_rate(request.args.get("currency", config.BASE_CURRENCY))


@bp.errorhandler(BadParam)
def bad_param(e):
    return fail("BAD_PARAMETER", str(e), 400)


@bp.errorhandler(ValueError)
def bad_value(e):
    return fail("BAD_PARAMETER", str(e), 400)


@bp.get("/summary")
def summary():
    fx = _fx()
    data = analytics.summary(_filtered(), fx["rate"], request.args.get("granularity", "auto"))
    return ok(data, currency=fx["currency"], fx_source=fx["source"])


@bp.get("/filters")
def filters():
    store = current_app.config["STORE"]
    data = analytics.filter_options(store.snapshot())
    data["currencies"] = currency.supported()
    return ok(data)


@bp.get("/orders")
def orders():
    fx = _fx()
    data = analytics.orders_page(
        _filtered(),
        fx["rate"],
        page=_int_arg("page", 1),
        page_size=_int_arg("page_size", 10),
        sort=request.args.get("sort", "order_date"),
        direction="asc" if request.args.get("dir") == "asc" else "desc",
    )
    return ok(data, currency=fx["currency"])


@bp.get("/orders/<order_id>")
def order_detail(order_id):
    fx = _fx()
    store = current_app.config["STORE"]
    data = analytics.order_detail(store.snapshot(), order_id, fx["rate"])
    if data is None:
        return fail("NOT_FOUND", f"order {order_id} not found", 404)
    return ok(data, currency=fx["currency"])


@bp.get("/categories/<name>")
def category_detail(name):
    fx = _fx()
    # drill-down respects the date / status filters but not the category one
    data = analytics.category_products(_filtered(use_category=False), name, fx["rate"])
    if data is None:
        return fail("NOT_FOUND", f"no data for category '{name}'", 404)
    return ok(data, currency=fx["currency"])
