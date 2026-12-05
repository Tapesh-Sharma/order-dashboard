import logging

from flask import Flask, request

import config
from api import ingest, analytics_routes
from api.responses import ok, fail
from store import Store

log = logging.getLogger("orders")


def create_app(data_dir=config.DATA_DIR, autoload=True):
    app = Flask(__name__)
    store = Store()
    app.config["STORE"] = store

    if autoload:
        for line in store.load_folder(data_dir):
            log.warning("startup load -> %s", line)

    app.register_blueprint(ingest.bp)
    app.register_blueprint(analytics_routes.bp)

    @app.get("/health")
    def health():
        df = store.snapshot()
        return ok({"status": "up", "rows": int(len(df))})

    # frontend runs on another port while developing
    @app.after_request
    def cors(resp):
        resp.headers["Access-Control-Allow-Origin"] = "*"
        resp.headers["Access-Control-Allow-Headers"] = "Content-Type"
        resp.headers["Access-Control-Allow-Methods"] = "GET,POST,OPTIONS"
        return resp

    @app.route("/<path:_>", methods=["OPTIONS"])
    def preflight(_):
        return "", 204

    @app.errorhandler(404)
    def not_found(_):
        return fail("NOT_FOUND", f"no route for {request.path}", 404)

    @app.errorhandler(405)
    def wrong_method(_):
        return fail("METHOD_NOT_ALLOWED", f"{request.method} not allowed here", 405)

    @app.errorhandler(Exception)
    def crash(e):
        log.exception("unhandled error")
        return fail("SERVER_ERROR", "something went wrong on the server", 500)

    return app


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO)
    create_app().run(host="0.0.0.0", port=5000, debug=False)
