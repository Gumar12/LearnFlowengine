import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    globals: true,
    passWithNoTests: true,
    projects: [
      {
        extends: true,
        test: {
          name: "node",
          environment: "node",
          include: ["src/**/*.test.{ts,tsx}", "tests/**/*.test.{ts,tsx}"],
          exclude: ["tests/card-ui/**/*.test.{ts,tsx}"]
        }
      },
      {
        extends: true,
        test: {
          name: "jsdom",
          environment: "jsdom",
          setupFiles: ["@testing-library/jest-dom/vitest"],
          include: ["tests/card-ui/**/*.test.{ts,tsx}"]
        }
      }
    ]
  }
});
