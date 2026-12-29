import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";
import { resetAiStatus } from "@/ai/client";

// Server tests run in Node, where there is no DOM to set up.
if (typeof window !== "undefined") {
  afterEach(() => {
    cleanup();
    localStorage.clear();
    resetAiStatus();
  });

  // Recharts' ResponsiveContainer needs ResizeObserver, which jsdom lacks.
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

  // jsdom doesn't implement scrolling.
  window.scrollTo = () => {};
  Element.prototype.scrollIntoView ??= () => {};
}
