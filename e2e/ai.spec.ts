import { expect, test, type Page } from "@playwright/test";

/**
 * Exercises the Cohere-powered features against a stubbed proxy, so the
 * suite needs no API key and never calls Cohere.
 */
const shot = (page: Page, name: string) =>
  page.screenshot({ path: `test-results/screenshots/${test.info().project.name}-ai-${name}.png` });

test.beforeEach(async ({ page }) => {
  await page.route("**/api/ai/status", (route) => route.fulfill({ json: { enabled: true, provider: "cohere" } }));
  await page.route("**/api/ai/chat", async (route) => {
    const body = route.request().postDataJSON() as { documents: { id: string }[] };
    expect(body.documents.some((d) => d.id === "seed-curry")).toBe(true);
    const text = "The Vegetable curry trays from Spice Route Kitchen are vegan, gluten-free and halal. Pick them up before this evening and reheat before serving.";
    const cited = "Vegetable curry trays";
    await route.fulfill({
      json: { text, citations: [{ start: text.indexOf(cited), end: text.indexOf(cited) + cited.length, text: cited, sources: ["seed-curry"] }] },
    });
  });
  await page.route("**/api/ai/rerank", async (route) => {
    const body = route.request().postDataJSON() as { documents: string[] };
    const order = body.documents
      .map((d, index) => ({ index, score: /curry/i.test(d) ? 0.94 : /produce/i.test(d) ? 0.61 : 0.08 }))
      .sort((a, b) => b.score - a.score);
    await route.fulfill({ json: { results: order } });
  });
  await page.route("**/api/ai/recipes", (route) =>
    route.fulfill({
      json: {
        recipes: [
          { title: "Apple bread pudding", uses: ["sourdough", "apples"], steps: ["Cube the bread", "Soak in milk, egg and cinnamon", "Fold in sliced apples", "Bake 40 minutes at 180 °C"], minutes: 55 },
          { title: "Garden panzanella", uses: ["sourdough", "peppers", "greens"], steps: ["Toast bread cubes", "Chop peppers and greens", "Toss with oil and vinegar"], minutes: 20 },
          { title: "Garlic croutons", uses: ["sourdough"], steps: ["Cube the bread", "Toss with oil and garlic", "Bake until crisp"], minutes: 15 },
        ],
      },
    }),
  );
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("helper answers with cited listings", async ({ page }) => {
  await page.getByRole("button", { name: "Open helper" }).click();
  const dialog = page.getByRole("dialog", { name: "FoodLoop helper" });
  await expect(dialog).toContainText("Powered by Cohere");
  await dialog.getByLabel("Ask the helper").fill("Is there anything halal I can pick up today?");
  await dialog.getByRole("button", { name: "Send" }).click();
  await expect(dialog.locator("mark", { hasText: "Vegetable curry trays" })).toBeVisible();
  await expect(dialog.getByLabel("Sources").getByRole("link", { name: "Vegetable curry trays" })).toBeVisible();
  await shot(page, "helper");
  await dialog.getByLabel("Sources").getByRole("link", { name: "Vegetable curry trays" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Vegetable curry trays" })).toBeVisible();
});

test("describe what you need ranks food with Rerank", async ({ page }) => {
  await page.goto("/#/food");
  await expect(page.getByText("Ranked by Cohere Rerank")).toBeVisible();
  await page.getByRole("textbox", { name: "Describe what you need" }).fill("hot vegan dinner for a shelter tonight");
  await page.getByRole("button", { name: "Find matches" }).click();
  const results = page.getByRole("region", { name: "Describe what you need" }).getByRole("listitem");
  await expect(results.first()).toContainText("Vegetable curry trays");
  await expect(results.first()).toContainText("94%");
  await shot(page, "search");
});

test("recipe ideas for a listing", async ({ page }) => {
  await page.goto("/#/food/seed-sourdough");
  await page.getByRole("button", { name: "Suggest recipes" }).click();
  await expect(page.getByRole("heading", { name: "Apple bread pudding" })).toBeVisible();
  await page.getByRole("heading", { name: "Recipe ideas" }).scrollIntoViewIfNeeded();
  await shot(page, "recipes");
});
