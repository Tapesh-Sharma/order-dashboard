from flask import Blueprint, request, current_app

import loaders
from api.responses import ok, fail

bp = Blueprint("ingest", __name__, url_prefix="/ingest")


def _read_body():
    """accepts either a multipart upload (field name 'file') or the raw request body"""
    if "file" in request.files:
        raw = request.files["file"].read()
    else:
        raw = request.get_data()
    if not raw or not raw.strip():
        raise loaders.IngestError("empty request: send a file (field 'file') or the raw content")
    try:
        return raw.decode("utf-8-sig")
    except UnicodeDecodeError:
        raise loaders.IngestError("file must be utf-8 text")


def _handle(parse, ingest_name):
    try:
        text = _read_body()
        store = current_app.config["STORE"]
        result = getattr(store, ingest_name)(parse(text))
    except loaders.IngestError as e:
        return fail("INVALID_INPUT", str(e), 400)
    return ok(result, 201)


@bp.post("/json")
def ingest_json():
    return _handle(loaders.parse_json, "ingest_orders")


@bp.post("/xml")
def ingest_xml():
    return _handle(loaders.parse_xml, "ingest_shipments")


@bp.post("/csv")
def ingest_csv():
    return _handle(loaders.parse_csv, "ingest_products")
