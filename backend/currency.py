import threading
import time

import requests

import config

_cache = {"rates": None, "fetched_at": 0, "source": None}
_lock = threading.Lock()


def _load_rates():
    now = time.time()
    with _lock:
        if _cache["rates"] and now - _cache["fetched_at"] < config.FX_TTL_SECONDS:
            return _cache["rates"], _cache["source"]

        try:
            res = requests.get(config.FX_URL, timeout=config.FX_TIMEOUT)
            res.raise_for_status()
            rates = res.json().get("rates")
            if not rates:
                raise ValueError("no rates in response")
            _cache.update(rates=rates, fetched_at=now, source="live")
        except Exception:
            # api down / no internet -> use the hardcoded table, and try again next time
            if not _cache["rates"]:
                _cache.update(rates=config.FALLBACK_RATES, fetched_at=now - config.FX_TTL_SECONDS + 60, source="fallback")
        return _cache["rates"], _cache["source"]


def get_rate(target):
    """how many <target> units for 1 INR"""
    target = (target or config.BASE_CURRENCY).upper()
    rates, source = _load_rates()
    if target not in rates:
        raise ValueError(f"unsupported currency '{target}'")
    return {"currency": target, "rate": float(rates[target]), "source": source}


def supported():
    return list(config.FALLBACK_RATES.keys())
