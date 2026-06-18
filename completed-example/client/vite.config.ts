import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Build into client/dist; the Express server serves this as the root page.
// During dev, proxy API calls to the Express server on :3000.
export default defineConfig({
  plugins: [react()],
  build: {
    outDir: "dist",
    emptyOutDir: true,
  },
  server: {
    proxy: {
      "/notes": "http://localhost:3000",
      "/healthz": "http://localhost:3000",
    },
  },
});
