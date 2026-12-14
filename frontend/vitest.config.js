import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // Pretend the browser is on the React dev address so Django's CORS rules apply.
    environmentOptions: { jsdom: { url: "http://localhost:5173" } },
    // These are integration tests: they talk to the REAL Django server (start it first).
    env: { VITE_API_URL: process.env.VITE_API_URL || "http://127.0.0.1:8000/api" },
    setupFiles: ["./vitest.setup.js"],
    testTimeout: 30000,
    fileParallelism: false,
  },
});
