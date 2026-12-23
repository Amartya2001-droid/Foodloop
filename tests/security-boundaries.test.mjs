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
