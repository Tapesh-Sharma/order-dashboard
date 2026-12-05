import os
import sys
import unittest

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import config
import loaders
from app import create_app


class PipelineTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.app = create_app(config.DATA_DIR)
        cls.client = cls.app.test_client()

    def get(self, url):
        res = self.client.get(url)
        return res.status_code, res.get_json()

    def test_broken_json_is_repaired(self):
        with open(os.path.join(config.DATA_DIR, "orders.json"), encoding="utf-8-sig") as f:
            orders = loaders.parse_json(f.read())
        self.assertEqual(len(orders), 2)
        self.assertEqual(orders[0]["customer"]["name"], "Rahul")

    def test_summary_numbers(self):
        code, body = self.get("/analytics/summary")
        self.assertEqual(code, 200)
        k = body["data"]["kpis"]
        self.assertEqual(k["total_orders"], 2)
        self.assertEqual(k["total_revenue"], 2800)  # 2*500 + 1200 + 3*200
        self.assertEqual(k["delayed_orders"], 1)

    def test_category_aggregation(self):
        _, body = self.get("/analytics/summary")
        cats = {c["category"]: c["revenue"] for c in body["data"]["category_revenue"]}
        self.assertEqual(cats, {"Electronics": 2200, "Furniture": 600})

    def test_filters(self):
        _, body = self.get("/analytics/summary?category=Furniture")
        self.assertEqual(body["data"]["kpis"]["total_orders"], 1)
        _, body = self.get("/analytics/summary?status=Delivered")
        self.assertEqual(body["data"]["kpis"]["total_revenue"], 2200)
        _, body = self.get("/analytics/summary?start=2024-01-02&end=2024-01-02")
        self.assertEqual(body["data"]["kpis"]["total_orders"], 1)

    def test_bad_params(self):
        code, body = self.get("/analytics/summary?start=nonsense")
        self.assertEqual(code, 400)
        self.assertFalse(body["success"])
        code, _ = self.get("/analytics/summary?currency=XXX")
        self.assertEqual(code, 400)
        code, _ = self.get("/analytics/orders/9999")
        self.assertEqual(code, 404)

    def test_pagination(self):
        _, body = self.get("/analytics/orders?page_size=1&page=2")
        self.assertEqual(body["data"]["total"], 2)
        self.assertEqual(len(body["data"]["items"]), 1)
        self.assertEqual(body["data"]["total_pages"], 2)

    def test_drilldown(self):
        _, body = self.get("/analytics/categories/Electronics")
        names = [p["name"] for p in body["data"]["products"]]
        self.assertEqual(names, ["Phone", "Laptop"])
        _, body = self.get("/analytics/orders/1001")
        self.assertEqual(body["data"]["total"], 2200)

    def test_ingest_endpoint_and_bad_input(self):
        app = create_app(autoload=False)
        c = app.test_client()
        res = c.post("/ingest/json", data=b"{not json")
        self.assertEqual(res.status_code, 400)
        good = b'{"orders":[{"order_id":"1","customer":{"id":"C1","name":"A"},"items":[{"product_id":"X","qty":"2","price":"10"},{"product_id":"Y","qty":"abc","price":5}],"order_date":"2024-03-01"}]}'
        res = c.post("/ingest/json", data=good)
        self.assertEqual(res.status_code, 201)
        self.assertEqual(res.get_json()["data"]["warning_count"], 1)
        # product X is unknown -> falls into Uncategorized instead of crashing
        body = c.get("/analytics/summary").get_json()
        self.assertEqual(body["data"]["category_revenue"][0]["category"], "Uncategorized")
        self.assertEqual(body["data"]["kpis"]["total_revenue"], 20)


if __name__ == "__main__":
    unittest.main()
