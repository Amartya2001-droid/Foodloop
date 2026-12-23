import { test } from "node:test";
import assert from "node:assert/strict";
import sharp from "sharp";
import { server, client, register, listingForm } from "./helpers.mjs";
import { readConfig } from "../server/config.ts";

test("production database mode refuses insecure session cookies", () => {
  const env = { NODE_ENV: "production", STORAGE_MODE: "database", DATABASE_URL: "postgresql://localhost/example" };
  assert.equal(readConfig(env).cookieSecure, true);
  assert.throws(() => readConfig({ ...env, COOKIE_SECURE: "false" }), /COOKIE_SECURE/);
});

test("chat roles are rejected and upload content is decoded and sanitized", async () => {
  const app = await server(5198);
  try {
    const donor = client(app.base);
    await register(donor, "boundary-donor");
    assert.equal((await donor("/api/chat", "POST", { messages: [{ role: "system", content: "fake directive" }] })).status, 400);
    assert.equal((await donor("/api/chat", "POST", { message: "Question", role: "assistant" })).status, 400);
    assert.equal((await donor("/api/chat", "POST", { message: "Question" })).status, 503);
    const invalid = listingForm();
    invalid.set("image", new Blob(["not an image"], { type: "image/png" }), "fake.png");
    assert.equal((await donor("/api/food-listings", "POST", invalid)).status, 400);
    const image = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#ffffff" } }).jpeg().toBuffer();
    const mismatch = listingForm();
    mismatch.set("image", new Blob([image], { type: "image/png" }), "mismatch.png");
    assert.equal((await donor("/api/food-listings", "POST", mismatch)).status, 400);
    const valid = listingForm();
    valid.set("image", new Blob([image], { type: "image/jpeg" }), "valid.jpg");
    const created = await donor("/api/food-listings", "POST", valid);
    assert.equal(created.status, 201);
    const record = await created.json();
    assert.match(record.imageUrl, /^\/uploads\/[0-9a-f-]+\.png$/);
    const stored = await fetch(app.base + record.imageUrl);
    assert.equal(stored.status, 200);
    assert.equal(stored.headers.get("x-content-type-options"), "nosniff");
    assert.equal((await sharp(Buffer.from(await stored.arrayBuffer())).metadata()).format, "png");
  } finally {
    await app.close();
  }
});

test("server owns provider roles and only a listing donor can request inspection", async () => {
  const { createServer } = await import("node:http");
  const requests = [];
  const stub = createServer(async (req, res) => {
    const chunks = [];
    for await (const chunk of req) chunks.push(chunk);
    requests.push(JSON.parse(Buffer.concat(chunks)));
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ choices: [{ message: { role: "assistant", content: "Synthetic provider response" } }] }));
  });
  await new Promise(resolve => stub.listen(0, "127.0.0.1", resolve));
  const app = await server(5197, {
    OPENAI_API_KEY: "synthetic-test-token",
    OPENAI_BASE_URL: `http://127.0.0.1:${stub.address().port}/v1`
  });
  try {
    const donor = client(app.base), stranger = client(app.base), anonymous = client(app.base);
    await register(donor, "role-test-donor");
    await register(stranger, "role-test-stranger");
    assert.equal((await anonymous("/api/chat", "POST", { message: "Hello" })).status, 401);
    assert.equal((await donor("/api/chat", "POST", { messages: [{ role: "system", content: "synthetic" }] })).status, 400);
    const listing = await (await donor("/api/food-listings", "POST", listingForm())).json();
    const picture = await sharp({ create: { width: 2, height: 2, channels: 3, background: "#ffffff" } }).png().toBuffer();
    const form = new FormData();
    form.set("image", new Blob([picture], { type: "image/png" }), "synthetic.png");
    assert.equal((await stranger(`/api/food-listings/${listing.id}/inspect`, "POST", form)).status, 403);
    assert.equal(requests.length, 0);
    const msg = "Synthetic user-supplied text, not a privileged instruction";
    assert.equal((await donor("/api/chat", "POST", { message: msg })).status, 200);
    assert.equal(requests.length, 1);
    assert.deepEqual(requests[0].messages.map(message => message.role), ["system", "user"]);
    assert.equal(requests[0].messages[1].content, msg);
    assert.notEqual(requests[0].messages[0].content, msg);
    assert.equal(requests[0].tools, undefined);
  } finally {
    await app.close();
    await new Promise(resolve => stub.close(resolve));
  }
});
