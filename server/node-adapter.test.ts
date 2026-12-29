// @vitest-environment node
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { nodeHandler } from "./node-adapter";

describe("node adapter", () => {
  let server: Server;
  let url = "";

  beforeAll(async () => {
    server = createServer((req, res) => void nodeHandler(req, res, {}));
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  });
  afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

  it("serves status and passes POST bodies through", async () => {
    expect(await (await fetch(`${url}/api/ai/status`)).json()).toEqual({ enabled: false, provider: "cohere" });
    const res = await fetch(`${url}/api/ai/chat`, { method: "POST", body: JSON.stringify({ messages: [] }) });
    expect(res.status).toBe(503);
  });
});
