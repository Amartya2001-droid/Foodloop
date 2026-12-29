import { mergeConfig, defineConfig } from "vitest/config";
import viteConfig from "./vite.config";

const base = typeof viteConfig === "function" ? viteConfig({ mode: "test", command: "serve" }) : viteConfig;

export default mergeConfig(
  base,
  defineConfig({
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      css: false,
      include: ["src/**/*.test.{ts,tsx}", "server/**/*.test.ts"],
    },
  }),
);
