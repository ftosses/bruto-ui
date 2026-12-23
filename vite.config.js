import { defineConfig } from "vite";

const pages = ["index", "press", "stretch", "corners", "overlap", "dots", "pile", "freeze", "drawers", "receipt", "letter", "clock", "knock"];

export default defineConfig({
  root: "demo",
  server: { fs: { allow: [".."] } },
  build: { outDir: "../dist", emptyOutDir: true, rollupOptions: { input: pages.map((p) => `demo/${p}.html`) } },
});
