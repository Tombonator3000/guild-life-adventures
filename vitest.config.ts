import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react-swc";
import path from "path";

const nodeTestGlobs = [
  "src/data/**/*.test.ts",
  "src/lib/**/*.test.ts",
  "src/store/**/*.test.ts",
  "src/hooks/ai/**/*.test.ts",
  "src/test/!(appUpdateMonitor|example|workPreview).test.ts",
];

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    setupFiles: ["./src/test/setup.ts"],
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: nodeTestGlobs,
        },
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          include: ["src/**/*.{test,spec}.{ts,tsx}"],
          exclude: ["**/node_modules/**", ...nodeTestGlobs],
        },
      },
    ],
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
