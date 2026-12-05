import { useState } from "react";
import Icon from "./Icons";
import { useDashboard } from "../state/DashboardContext";

const links = [
  { id: "top", label: "Dashboard", icon: "dashboard" },
  { id: "categories", label: "Products", icon: "products" },
  { id: "delivery", label: "Shipments", icon: "truck" },
  { id: "orders", label: "Orders", icon: "orders" },
];

export default function Sidebar() {
  const { state, dispatch } = useDashboard();
  const [active, setActive] = useState("top");

  const go = (id) => {
    setActive(id);
    dispatch({ type: "toggleSidebar", value: false });
    const el = id === "top" ? document.documentElement : document.getElementById(id);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <>
      <div className={"backdrop" + (state.sidebarOpen ? " show" : "")} onClick={() => dispatch({ type: "toggleSidebar", value: false })} />
      <aside className={"sidebar" + (state.sidebarOpen ? " open" : "")}>
        <div className="brand">
          <svg width="40" height="40" viewBox="0 0 32 32" aria-hidden="true">
            <rect width="32" height="32" rx="9" fill="#2065D1" />
            <path d="M7 22l5-8 5 5 8-11" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span>Order Insights</span>
        </div>

        <div className="profile">
          <div className="avatar">A</div>
          <div>
            <div className="profile-name">Admin</div>
            <div className="profile-role">Operations</div>
          </div>
        </div>

        <nav>
          {links.map((l) => (
            <button key={l.id} className={"nav-item" + (active === l.id ? " active" : "")} onClick={() => go(l.id)}>
              <Icon name={l.icon} />
              {l.label}
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
}
