import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.environ.get("DATA_DIR", os.path.join(BASE_DIR, "data"))

# an order is "delayed" if shipment status says so OR it took longer than this many days
DELAY_DAYS = int(os.environ.get("DELAY_DAYS", 5))

# prices in the data files are assumed to be in INR
BASE_CURRENCY = "INR"
FX_URL = "https://open.er-api.com/v6/latest/INR"
FX_TTL_SECONDS = 3600
FX_TIMEOUT = 4

# used only when the exchange rate api cannot be reached
FALLBACK_RATES = {"INR": 1.0, "USD": 0.012, "EUR": 0.011, "GBP": 0.0095}

MAX_PAGE_SIZE = 100
