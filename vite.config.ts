import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true,
    port: 5173,
    allowedHosts: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
        configure(proxy) {
          proxy.on("error", (_err, _req, res) => {
            if (res && typeof (res as { writeHead?: unknown }).writeHead === "function" && !(res as { headersSent?: boolean }).headersSent) {
              (res as { writeHead: (c: number, h: Record<string, string>) => void; end: (b: string) => void }).writeHead(503, {
                "content-type": "application/json",
              });
              (res as { end: (b: string) => void }).end(JSON.stringify({ error: "api-offline" }));
            }
          });
        },
      },
      // spec sites built by the overnight pipeline + gift builds are served by the API server
      "/specs": {
        target: "http://127.0.0.1:8787",
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 4173,
    allowedHosts: true,
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
});
