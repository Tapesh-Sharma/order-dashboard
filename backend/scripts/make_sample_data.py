"""Makes a bigger (clean) dataset so the charts have something to show.

    python scripts/make_sample_data.py          -> writes ./sample_big/
    DATA_DIR=sample_big python app.py           -> run the api on it
"""
import json
import os
import random
from datetime import date, timedelta

random.seed(7)
out = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "sample_big")
os.makedirs(out, exist_ok=True)

products = [
    ("P101", "Laptop", "Electronics", 28000), ("P102", "Phone", "Electronics", 12000),
    ("P103", "Chair", "Furniture", 3200), ("P104", "Desk", "Furniture", 7800),
    ("P105", "Headphones", "Accessories", 2400), ("P106", "Backpack", "Accessories", 1800),
    ("P107", "Notebook", "Stationery", 120), ("P108", "Pen Set", "Stationery", 250),
    ("P109", "Mixer", "Home Appliances", 4200), ("P110", "Kettle", "Home Appliances", 1500),
]
customers = ["Rahul", "Anita", "Vikram", "Sneha", "Arjun", "Meera", "Karan", "Divya", "Rohan", "Pooja"]

orders, shipments = [], []
start = date(2024, 1, 1)
for i in range(1, 241):
    oid = str(1000 + i)
    d = start + timedelta(days=random.randint(0, 180))
    items = []
    for p in random.sample(products, random.randint(1, 3)):
        items.append({"product_id": p[0], "qty": random.randint(1, 4), "price": round(p[3] * random.uniform(0.9, 1.1))})
    cid = random.randint(0, len(customers) - 1)
    orders.append({
        "order_id": oid,
        "customer": {"id": f"C{cid + 1:03d}", "name": customers[cid]},
        "items": items,
        "order_date": d.isoformat(),
    })
    days = random.choice([2, 3, 3, 4, 4, 5, 6, 7, 9])
    shipments.append((f"S{i:03d}", oid, days, "Delayed" if days > 5 else "Delivered"))

with open(os.path.join(out, "orders.json"), "w") as f:
    json.dump({"orders": orders}, f, indent=2)

with open(os.path.join(out, "products.csv"), "w") as f:
    f.write("ProductID,ProductName,Category\n")
    for p in products:
        f.write(f"{p[0]},{p[1]},{p[2]}\n")

with open(os.path.join(out, "shipments.xml"), "w") as f:
    f.write("<shipments>\n")
    for s in shipments:
        f.write(f"  <shipment>\n    <shipment_id>{s[0]}</shipment_id>\n    <order_id>{s[1]}</order_id>\n"
                f"    <delivery_days>{s[2]}</delivery_days>\n    <status>{s[3]}</status>\n  </shipment>\n")
    f.write("</shipments>\n")

print("written to", out)
