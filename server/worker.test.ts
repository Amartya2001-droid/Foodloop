// @vitest-environment node
import worker from "./worker";

describe("worker entry", () => {
  it("serves the status route from the Worker root", async () => {
    const res = await worker.fetch(new Request("https://foodloop-ai.example.workers.dev/status"), {});
    expect(await res.json()).toEqual({ enabled: false, provider: "cohere" });
  });
});
