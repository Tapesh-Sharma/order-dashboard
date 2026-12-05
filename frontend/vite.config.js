import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api/* is forwarded to the flask server so we don't need cors in dev
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ""),
      },
    },
  },
});
