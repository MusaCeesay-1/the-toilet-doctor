import { defineConfig } from "vite";
export default defineConfig({
  publicDir: false,
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: "published",
    emptyOutDir: false,
    lib: {
      entry: "src/main.tsx",
      name: "Booking",
      formats: ["iife"],
      fileName: () => "booking.js",
      cssFileName: "booking",
    },
  },
});
