import { createContext, useContext, useMemo, useReducer } from "react";

const emptyFilters = { start: "", end: "", category: "", status: "" };

const initialState = {
  filters: emptyFilters,
  currency: "INR",
  metric: "revenue", // revenue | orders
  drillCategory: null,
  orderId: null,
  page: 1,
  sort: "order_date",
  dir: "desc",
  sidebarOpen: false,
  refreshKey: 0,
};

function reducer(state, action) {
  switch (action.type) {
    case "setFilter":
      return { ...state, filters: { ...state.filters, [action.key]: action.value }, page: 1 };
    case "resetFilters":
      return { ...state, filters: emptyFilters, page: 1 };
    case "setCurrency":
      return { ...state, currency: action.value };
    case "setMetric":
      return { ...state, metric: action.value };
    case "drill":
      return { ...state, drillCategory: action.value };
    case "openOrder":
      return { ...state, orderId: action.value };
    case "setPage":
      return { ...state, page: action.value };
    case "setSort": {
      const same = state.sort === action.value;
      return { ...state, sort: action.value, dir: same && state.dir === "desc" ? "asc" : "desc", page: 1 };
    }
    case "toggleSidebar":
      return { ...state, sidebarOpen: action.value ?? !state.sidebarOpen };
    case "refresh":
      return { ...state, refreshKey: state.refreshKey + 1 };
    default:
      return state;
  }
}

const Ctx = createContext(null);

export function DashboardProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  // query params that every analytics call shares
  const params = useMemo(
    () => ({ ...state.filters, currency: state.currency }),
    [state.filters, state.currency]
  );

  const value = useMemo(() => ({ state, dispatch, params }), [state, params]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useDashboard() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useDashboard must be used inside DashboardProvider");
  return ctx;
}
