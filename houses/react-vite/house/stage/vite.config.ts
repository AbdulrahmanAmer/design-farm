import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { fromHouse } from "../maker/plugin.ts";

export default defineConfig({
  root: fileURLToPath(new URL(".", import.meta.url)),
  base: "./",
  plugins: [fromHouse(), react()],
  resolve: { alias: { "@house": fileURLToPath(new URL("../made/index.ts", import.meta.url)) }, dedupe: ["react", "react-dom"] },
  build: { outDir: "dist", emptyOutDir: true },
});
