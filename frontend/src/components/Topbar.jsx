import { useState } from "react";
import Icon from "./Icons";
import UploadModal from "./UploadModal";
import { useDashboard } from "../state/DashboardContext";

export default function Topbar({ currencies, fxSource }) {
  const { state, dispatch } = useDashboard();
  const [uploading, setUploading] = useState(false);

  return (
    <header className="topbar">
      <button className="icon-btn menu-btn" onClick={() => dispatch({ type: "toggleSidebar" })} aria-label="Menu">
        <Icon name="menu" />
      </button>

      <div className="topbar-right">
        <label className="select-wrap" title={fxSource === "fallback" ? "Live rates unavailable, using approximate rates" : "Live exchange rate"}>
          <span className="sr-only">Currency</span>
          <select value={state.currency} onChange={(e) => dispatch({ type: "setCurrency", value: e.target.value })}>
            {(currencies.length ? currencies : ["INR", "USD"]).map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
          {fxSource === "fallback" && <span className="dot warn" />}
        </label>

        <button className="btn btn-outline" onClick={() => dispatch({ type: "refresh" })}>
          <Icon name="refresh" size={16} /> Refresh
        </button>
        <button className="btn btn-primary" onClick={() => setUploading(true)}>
          <Icon name="upload" size={16} /> Upload data
        </button>
        <div className="avatar small">A</div>
      </div>

      {uploading && <UploadModal onClose={() => setUploading(false)} onDone={() => dispatch({ type: "refresh" })} />}
    </header>
  );
}
