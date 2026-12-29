import { expect, test, type Page } from "@playwright/test";

const shot = (page: Page, name: string) =>
  page.screenshot({ path: `test-results/screenshots/${test.info().project.name}-${name}.png`, fullPage: false });

test.beforeEach(async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.clear());
  await page.reload();
});

test("home page introduces FoodLoop", async ({ page }) => {
  await expect(page.getByRole("heading", { level: 1 })).toContainText("bin");
  await expect(page.getByRole("heading", { name: "Ready for pickup" })).toBeVisible();
  await page.waitForLoadState("networkidle");
  await shot(page, "home");
});

test("browse, filter and map the food", async ({ page }) => {
  await page.goto("/#/food");
  await expect(page.getByRole("link", { name: "Mixed produce box" })).toBeVisible();
  await shot(page, "find-food");

  await page.getByRole("searchbox", { name: /search food/i }).fill("bread");
  await expect(page.getByText("Nothing matches those filters.")).toBeVisible();
  await page.getByRole("searchbox", { name: /search food/i }).fill("");

  await page.getByRole("tab", { name: "Map" }).click();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await page.waitForLoadState("networkidle");
  await shot(page, "map");
});

test("post food, reserve it, collect it and see the impact", async ({ page }) => {
  await page.goto("/#/post");
  await page.getByLabel("Title").fill("Leftover lasagna");
  await page.getByLabel("Description").fill("Two pans of vegetable lasagna from a cancelled lunch. Contains wheat and dairy.");
  await page.getByLabel("Category").selectOption("prepared");
  await page.getByLabel("Quantity").fill("2 pans");
  await page.getByLabel("Approx. weight (kg)").fill("6");
  await page.getByText("Refrigerated").click();
  await page.getByLabel("vegetarian").check();
  await page.getByLabel("Donor name").fill("Harbour Café");
  await page.getByLabel("Drop-off partner (optional)").selectOption({ label: "Dartmouth Commons Fridge" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "post-food");
  await page.getByRole("button", { name: "Post listing" }).click();

  await expect(page.getByRole("heading", { level: 1, name: "Leftover lasagna" })).toBeVisible();
  await expect(page.getByText("No temperature reading recorded yet.")).toBeVisible();
  await page.getByLabel("Temp (°C)").fill("3.4");
  await page.getByRole("button", { name: "Log" }).click();
  await expect(page.getByText(/3.4 °C is within the 4 °C target/)).toBeVisible();

  await page.getByLabel("Your name or organization").fill("Quinpool Warm Meal Shelter");
  await page.getByLabel("Phone or email").fill("kitchen@example.org");
  await page.evaluate(() => window.scrollTo(0, 0));
  await shot(page, "listing-detail");
  await page.getByRole("button", { name: "Reserve" }).click();
  await expect(page.getByRole("heading", { name: "Reserved" })).toBeVisible();

  await page.goto("/#/pickups");
  await page.getByRole("button", { name: "Mark Leftover lasagna collected" }).click();
  await expect(page.getByRole("heading", { name: /Collected \(4\)/ })).toBeVisible();

  await page.goto("/#/impact");
  await expect(page.getByText("Food rescued").locator("..")).toContainText("65 kg");
  await expect(page.locator("a[aria-current=page]").first()).toHaveText("Impact");
  await shot(page, "impact");
});

test("fridge monitor and helper", async ({ page }) => {
  await page.goto("/#/monitor");
  await expect(page.getByRole("article")).toHaveCount(3);
  await shot(page, "monitor");

  await page.getByRole("button", { name: "Open helper" }).click();
  await page.getByRole("button", { name: "How cold should a fridge be?" }).click();
  await expect(page.getByRole("dialog")).toContainText("4 °C or colder");
  await shot(page, "helper");
});

test("dark mode", async ({ page }) => {
  await page.getByRole("button", { name: /switch to dark mode/i }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.goto("/#/food");
  await expect(page.getByRole("link", { name: "Mixed produce box" })).toBeVisible();
  await shot(page, "dark");
});
