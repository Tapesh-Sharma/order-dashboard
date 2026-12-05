const BASE = import.meta.env.VITE_API_URL || "/api";

export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

function toQuery(params = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== "" && v !== null && v !== undefined) q.append(k, v);
  });
  const s = q.toString();
  return s ? `?${s}` : "";
}

async function parse(res) {
  let body = null;
  try {
    body = await res.json();
  } catch {
    // proxy error page / server down
    throw new ApiError("Cannot reach the server. Is the backend running?", res.status);
  }
  if (!res.ok || body.success === false) {
    throw new ApiError(body?.error?.message || "Request failed", res.status);
  }
  return body;
}

export async function get(path, params, signal) {
  let res;
  try {
    res = await fetch(`${BASE}${path}${toQuery(params)}`, { signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new ApiError("Network error. Check your connection and the backend.", 0);
  }
  return parse(res);
}

export async function upload(kind, file) {
  const form = new FormData();
  form.append("file", file);
  let res;
  try {
    res = await fetch(`${BASE}/ingest/${kind}`, { method: "POST", body: form });
  } catch {
    throw new ApiError("Network error while uploading.", 0);
  }
  return parse(res);
}
