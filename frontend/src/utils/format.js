export function money(value, currency = "INR") {
  const v = Number(value) || 0;
  const big = Math.abs(v) >= 100000;
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    notation: big ? "compact" : "standard",
    maximumFractionDigits: big ? 1 : v % 1 === 0 ? 0 : 2,
  }).format(v);
}

export function compactNumber(value) {
  return new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}

export function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" });
}

export function shortLabel(iso, granularity) {
  const d = new Date(iso + "T00:00:00");
  if (granularity === "month") return d.toLocaleDateString("en-GB", { month: "short", year: "2-digit" });
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function statusTone(status) {
  if (status === "Delivered") return "success";
  if (status === "Delayed") return "danger";
  return "neutral";
}

export const PALETTE = ["#2065D1", "#1890FF", "#FFC107", "#FF4842", "#54D62C", "#7A0C2E", "#B78103"];

// round the top of an axis up to something readable (e.g. 1730 -> 2000)
export function niceMax(v) {
  if (v <= 0) return 1;
  const pow = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / pow;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10;
  return step * pow;
}
