import { resolve } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// The Studio is the app; ui/ and tokens/ are the library it renders. farm serve runs this config with its /api.
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  server: { host: "127.0.0.1", port: 5178, strictPort: true, fs: { allow: [".."] } },
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    rollupOptions: { input: { index: resolve(import.meta.dirname, "index.html"), stage: resolve(import.meta.dirname, "stage.html") } },
  },
});
