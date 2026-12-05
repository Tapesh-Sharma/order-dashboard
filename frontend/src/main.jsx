import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { DashboardProvider } from "./state/DashboardContext";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <DashboardProvider>
      <App />
    </DashboardProvider>
  </React.StrictMode>
);
