import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Allows Codespaces' forwarded-port proxy host through Vite's dev
    // server host check (Vite blocks unknown Host headers by default).
    allowedHosts: true,
  },
});