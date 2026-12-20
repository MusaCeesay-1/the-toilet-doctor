import { defineConfig } from "vite";
export default defineConfig({
  base: "./",
  publicDir: false,
  server: { host: "127.0.0.1" },
  preview: { host: "127.0.0.1" },
  build: {
    rolldownOptions: {
      input: ["index.html", "tranquil-wifi.html", "staff.html"],
    },
  },
  plugins: [
    {
      name: "bundle-page-scripts",
      // Keep the original HTML usable when opened directly from disk.
      transformIndexHtml: {
        order: "pre",
        handler(html) {
          html = html.replace(
            /<link rel="stylesheet" href="published\/booking.css" \/>|<script defer src="published\/booking.js"><\/script>/g,
            "",
          );
          if (html.includes('id="job-details"'))
            html = html.replace(
              "</body>",
              '<script type="module" src="./src/main.tsx"></script></body>',
            );
          return html.replace(
            /<script src="(contact|services|motion)\.js" defer>/g,
            '<script type="module" src="$1.js">',
          );
        },
      },
    },
  ],
});
