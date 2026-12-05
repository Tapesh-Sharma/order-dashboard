# Order Insights

A small full-stack analytics project. It ingests orders (JSON), shipments (XML) and products (CSV), joins them, and shows the results on a React dashboard.

- **Backend:** Python, Flask, pandas
- **Frontend:** React (Vite), Context + `useReducer` for state
- **Storage:** in-memory pandas DataFrames

> **AI assistance:** This project was built with the help of an AI assistant (Claude). I have gone through the code and can explain the design decisions below.

## Features

**Backend**
- Ingest endpoints for JSON, XML and CSV (file upload or raw body)
- Nested orders are flattened to one row per item, then joined with shipments and products
- Derived fields: line total, order total, delay flag, category aggregates
- Currency conversion using an exchange rate API, with a cached fallback
- Paginated orders endpoint and a category drill-down endpoint
- Consistent JSON responses and error handling

**Frontend**
- KPI cards: total orders, total revenue, delayed orders, average delivery days
- Charts: revenue trend (toggle Revenue / Orders), category-wise revenue, delivery performance
- Filters: date range, category, delivery status
- Drill-down: click a category to see its products, click an order to see its items
- Loading, error (with retry) and empty states
- Currency switcher, data upload dialog, responsive layout

## Getting started

Requirements: Python 3.10+ and Node 18+.

**1. Backend** (runs on port 5000)

```bash
cd backend
pip install -r requirements.txt
python app.py
```

The three files in `backend/data/` are loaded automatically on startup.

**2. Frontend** (runs on port 5173)

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. In development, Vite proxies `/api/*` to the Flask server, so no CORS setup is needed. To point at a different backend, set `VITE_API_URL`.

**3. Optional: larger sample data**

The provided files only contain two orders, which makes the charts sparse. To generate about 240 orders:

```bash
cd backend
python scripts/make_sample_data.py
# macOS / Linux
DATA_DIR=sample_big python app.py
# Windows PowerShell
$env:DATA_DIR="sample_big"; python app.py
```

**4. Tests**

```bash
cd backend
python -m unittest discover -s tests
```

## API

| Method | Endpoint | Description |
|---|---|---|
| POST | `/ingest/json` | Load orders |
| POST | `/ingest/xml` | Load shipments |
| POST | `/ingest/csv` | Load products |
| GET | `/analytics/summary` | KPIs, revenue trend, category revenue, delivery performance |
| GET | `/analytics/filters` | Options for the filter dropdowns |
| GET | `/analytics/orders` | Paginated orders (`page`, `page_size`, `sort`, `dir`) |
| GET | `/analytics/orders/<id>` | Items of a single order |
| GET | `/analytics/categories/<name>` | Products in a category (drill-down) |
| GET | `/health` | Health check |

Shared query parameters for the analytics endpoints: `start`, `end` (YYYY-MM-DD), `category`, `status`, `currency` (INR, USD, EUR, GBP).

Response format:

```json
{ "success": true, "data": { }, "meta": { } }
{ "success": false, "error": { "code": "BAD_PARAMETER", "message": "..." } }
```

Example:

```bash
curl "http://localhost:5000/analytics/summary?category=Furniture&currency=USD"
curl -X POST -F "file=@backend/data/orders.json" http://localhost:5000/ingest/json
```

## Data processing

1. **Parse.** `loaders.py` turns raw text into Python lists. The sample JSON and CSV files have every line wrapped in quotes with doubled inner quotes (as if exported through a spreadsheet). The loaders try normal parsing first, then fall back to unwrapping the lines.
2. **Flatten and clean.** `transform.py` converts nested orders into one row per item, converts types, and collects warnings for rows it has to skip.
3. **Join.** Items are joined to products on `product_id` and to shipments on `order_id` (left joins, so nothing is lost silently).
4. **Derive.** `line_total = qty * price`, `order_total` per order, and `is_delayed`.

Handling of bad or missing data:

| Case | Behaviour |
|---|---|
| Item with missing or invalid product id, qty or price | Skipped, reported in `warnings` |
| Order without an id or without items | Skipped, reported in `warnings` |
| Missing or invalid order date | Row kept, left out of the trend chart |
| Product not found in the products file | Category becomes `Uncategorized` |
| Order without a shipment | Status becomes `No Shipment` |
| Same order, product or shipment ingested again | Existing row is replaced (upsert) |
| Invalid dates or currency in a query | `400` with a clear message |

An order counts as **delayed** if its shipment status is "Delayed" or its delivery took more than `DELAY_DAYS` days (default 5, configurable with an environment variable).

## Design decisions

- **In-memory pandas instead of SQLite or PostgreSQL.** The dataset is small and every dashboard query is a group-by over the whole table, so pandas keeps the code short. Storage is isolated in `store.py`, which is the only file to replace if a database is needed later.
- **Currency.** Prices are assumed to be in INR. Rates come from `open.er-api.com` and are cached for one hour. If the API is unreachable, approximate fallback rates are used and the UI shows a small warning dot next to the currency selector.
- **Filters apply at item level.** Revenue sums the filtered items. Order counts use distinct order ids.
- **Server-side aggregation.** The frontend only renders, so numbers stay consistent and the API can be used on its own.
- **Charts are hand-written SVG.** The charts are simple, so this avoids a chart library dependency.
- **State management.** One Context with `useReducer` holds filters, currency, selected metric and drill-down state. Data fetching sits in a small `useApi` hook that cancels stale requests.

## Project structure

```
backend/
  app.py              Flask app factory, error handlers
  config.py           settings (paths, delay threshold, FX settings)
  loaders.py          JSON / XML / CSV parsing
  transform.py        flattening, cleaning, joins, derived fields
  store.py            in-memory data store
  analytics.py        KPIs, trends, aggregations, pagination
  currency.py         exchange rates with cache and fallback
  api/                route blueprints and response helpers
  data/               provided input files
  scripts/            sample data generator
  tests/              unit and API tests
frontend/
  src/
    api/              fetch wrapper
    hooks/            useApi, useSize
    state/            dashboard context and reducer
    components/       dashboard components
    utils/            formatting helpers
```

## Limitations and next steps

- Data is lost on restart (re-loaded from `backend/data/`). A database would fix this.
- No authentication on the ingest endpoints.
- Fallback exchange rates are approximate and hardcoded.
- Possible additions: caching for analytics responses, async ingestion for large files, frontend tests.
