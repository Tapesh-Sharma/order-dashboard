"""In-memory store (pandas).

Why not sqlite/postgres: the data is small, every dashboard query is a
group-by over the whole thing anyway, and pandas keeps the code short.
If the data grew a lot, this is the one file to swap for a real database.
"""
import os
import threading

import pandas as pd

import config
import loaders
import transform as tf


class Store:
    def __init__(self, delay_days=config.DELAY_DAYS):
        self.delay_days = delay_days
        self._lock = threading.RLock()
        self.orders = pd.DataFrame(columns=tf.ORDER_COLS)
        self.shipments = pd.DataFrame(columns=tf.SHIPMENT_COLS)
        self.products = pd.DataFrame(columns=tf.PRODUCT_COLS)
        self.df = pd.DataFrame()
        self._rebuild()

    # ---- ingest -------------------------------------------------------
    def ingest_orders(self, raw_list):
        new, warnings = tf.flatten_orders(raw_list)
        with self._lock:
            self.orders, dupes = self._upsert(self.orders, new, ["order_id", "product_id"])
            self._rebuild()
        return self._result(len(new), dupes, warnings)

    def ingest_shipments(self, raw_rows):
        new, warnings = tf.build_shipments(raw_rows)
        with self._lock:
            self.shipments, dupes = self._upsert(self.shipments, new, ["order_id"])
            self._rebuild()
        return self._result(len(new), dupes, warnings)

    def ingest_products(self, raw_rows):
        new, warnings = tf.build_products(raw_rows)
        with self._lock:
            self.products, dupes = self._upsert(self.products, new, ["product_id"])
            self._rebuild()
        return self._result(len(new), dupes, warnings)

    # ---- helpers ------------------------------------------------------
    @staticmethod
    def _upsert(old, new, keys):
        if old.empty:
            combined = new.copy()
        elif new.empty:
            combined = old.copy()
        else:
            combined = pd.concat([old, new], ignore_index=True)
        before = len(combined)
        combined = combined.drop_duplicates(subset=keys, keep="last").reset_index(drop=True)
        return combined, before - len(combined)

    @staticmethod
    def _result(rows, dupes, warnings):
        return {"rows_received": rows, "duplicates_replaced": dupes, "warnings": warnings[:50], "warning_count": len(warnings)}

    def _rebuild(self):
        self.df = tf.build_dataset(self.orders, self.shipments, self.products, self.delay_days)

    def snapshot(self):
        with self._lock:
            return self.df.copy()

    def load_folder(self, folder):
        """load the 3 default files if they exist. returns a short log"""
        log = []
        jobs = [
            ("orders.json", loaders.parse_json, self.ingest_orders),
            ("shipments.xml", loaders.parse_xml, self.ingest_shipments),
            ("products.csv", loaders.parse_csv, self.ingest_products),
        ]
        for name, parse, ingest in jobs:
            path = os.path.join(folder, name)
            if not os.path.exists(path):
                log.append(f"{name}: not found, skipped")
                continue
            try:
                with open(path, encoding="utf-8-sig") as f:
                    res = ingest(parse(f.read()))
                log.append(f"{name}: {res['rows_received']} rows")
            except loaders.IngestError as e:
                log.append(f"{name}: FAILED ({e})")
        return log
