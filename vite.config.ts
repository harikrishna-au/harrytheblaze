import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
    allowedHosts: [
      "61a0-2409-4091-800a-1611-f6c1-b25a-4c73-4ac2.ngrok-free.app",
    ],
    proxy: {
      "/api": {
        target: "http://localhost:8000",
        changeOrigin: true,
        secure: false,
      },
    },
  },
  plugins: [
    react(),
    mode === 'development' && componentTagger(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
      // The arena's video chat (simple-peer) expects these Node pieces in the browser.
      process: "process/browser",
      "monaco-editor/esm/vs/editor/editor.api.js": path.resolve(__dirname, "./src/arena/lib/monacoShim.ts"),
    },
  },
  define: { global: "globalThis" },
}));
