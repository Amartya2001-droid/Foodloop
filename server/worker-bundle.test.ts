// @vitest-environment node
import { readFileSync } from "node:fs";
import { build } from "esbuild";
import { describe, expect, it } from "vitest";

describe("cloudflare/worker.js", () => {
  it("is the current single-file build of the Worker (run npm run build:worker if this fails)", async () => {
    const result = await build({
      entryPoints: ["server/worker.ts"],
      bundle: true,
      format: "esm",
      target: "es2022",
      write: false,
      banner: { js: "// Generated from server/ by npm run build:worker. Paste into the Cloudflare dashboard; see the README." },
    });
    const committed = readFileSync("cloudflare/worker.js", "utf8");
    expect(committed).toBe(result.outputFiles[0].text);
    expect(committed).not.toMatch(/^import /m);
  });
});
