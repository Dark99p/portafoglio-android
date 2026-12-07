// Il banco di prova sul PC: pagina prova.html, costruita in dist-prova (fuori dall'APK, che usa solo dist).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1", port: 4318, strictPort: true },
  build: { outDir: "dist-prova", rollupOptions: { input: "prova.html" } },
});
