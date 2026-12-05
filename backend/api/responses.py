from flask import jsonify


def ok(data, status=200, **meta):
    body = {"success": True, "data": data}
    if meta:
        body["meta"] = meta
    return jsonify(body), status


def fail(code, message, status=400):
    return jsonify({"success": False, "error": {"code": code, "message": message}}), status
