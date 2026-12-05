import { useState } from "react";
import Icon from "./Icons";
import { upload } from "../api/client";

const slots = [
  { kind: "json", label: "Orders", accept: ".json" },
  { kind: "xml", label: "Shipments", accept: ".xml" },
  { kind: "csv", label: "Products", accept: ".csv" },
];

export default function UploadModal({ onClose, onDone }) {
  const [status, setStatus] = useState({}); // kind -> {type, text}

  const handle = async (kind, file) => {
    if (!file) return;
    setStatus((s) => ({ ...s, [kind]: { type: "busy", text: "Uploading..." } }));
    try {
      const res = await upload(kind, file);
      const d = res.data;
      const extra = d.warning_count ? `, ${d.warning_count} warning(s)` : "";
      setStatus((s) => ({ ...s, [kind]: { type: "ok", text: `${d.rows_received} rows loaded${extra}` } }));
      onDone();
    } catch (e) {
      setStatus((s) => ({ ...s, [kind]: { type: "err", text: e.message } }));
    }
  };

  return (
    <div className="modal-wrap" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()} role="dialog" aria-label="Upload data">
        <div className="modal-head">
          <h3>Upload data</h3>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        <p className="muted">New rows are merged with what is already loaded. Matching ids get replaced.</p>
        {slots.map((s) => (
          <label key={s.kind} className="upload-row">
            <span className="upload-label">{s.label} <small>/ingest/{s.kind}</small></span>
            <input type="file" accept={s.accept} onChange={(e) => handle(s.kind, e.target.files[0])} />
            {status[s.kind] && <span className={"upload-status " + status[s.kind].type}>{status[s.kind].text}</span>}
          </label>
        ))}
      </div>
    </div>
  );
}
