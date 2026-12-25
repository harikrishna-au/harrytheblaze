import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

/** `npm run dev:ui`: the whole site with a pretend sign-in and backend. It swaps the entry file and drops third-party scripts. */
const uiTestEntry = () => ({
  name: "ui-test-entry",
  transformIndexHtml: {
    order: "pre" as const,
    handler: (html: string) =>
      html
        .replace("/src/main.tsx", "/src/study/main.tsx")
        .replace(/<script async src="https:\/\/pagead2[\s\S]*?<\/script>/, ""),
  },
});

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
    mode === 'mock' && uiTestEntry(),
  ].filter(Boolean),
  resolve: {
    alias: {
      // No backend in UI-test mode. These come before "@" so they win.
      ...(mode === "mock" && {
        "@clerk/clerk-react": path.resolve(__dirname, "./src/study/mock/clerk.tsx"),
        "@/integrations/supabase/client": path.resolve(__dirname, "./src/study/mock/supabase.ts"),
      }),
      "@": path.resolve(__dirname, "./src"),
      // The arena's video chat (simple-peer) expects these Node pieces in the browser.
      process: "process/browser",
      "monaco-editor/esm/vs/editor/editor.api.js": path.resolve(__dirname, "./src/arena/lib/monacoShim.ts"),
    },
  },
  define: { global: "globalThis" },
  // UI-test mode swaps the entry, so scan that one.
  ...(mode === "mock" && { optimizeDeps: { entries: ["src/study/main.tsx"] } }),
}));
