import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The Studio is the app; ui/ and tokens/ are the library it renders. farm serve runs this config with its /api.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  // Named up front: found late, Vite optimizes them mid-session and reloads the page under a screenshot.
  optimizeDeps: { include: ["react", "react-dom/client", "react/jsx-runtime", "react/jsx-dev-runtime", "lucide-react"] },
  server: { host: "127.0.0.1", port: 5178, strictPort: true, fs: { allow: [".."] } },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: { input: { index: resolve(import.meta.dirname, "index.html"), stage: resolve(import.meta.dirname, "stage.html") } },
  },
});
