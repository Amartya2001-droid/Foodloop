import { emptyForm, toLocalInput, validateListingForm, type ListingFormState } from "./listingForm";

const now = new Date("2026-06-01T12:00:00");
const valid = (): ListingFormState => ({
  ...emptyForm(now),
  title: " Bagels ",
  category: "bakery",
  quantity: "2 dozen",
  weightKg: "2.46",
  donorName: "Corner Bagel",
  address: "1 Main St",
});

describe("validateListingForm", () => {
  it("accepts a complete form and trims values", () => {
    const { errors, value } = validateListingForm(valid(), now);
    expect(errors).toEqual({});
    expect(value).toMatchObject({ title: "Bagels", weightKg: 2.5, category: "bakery", organizationId: undefined });
  });

  it("reports every missing required field", () => {
    const { errors, value } = validateListingForm(emptyForm(now), now);
    expect(value).toBeUndefined();
    expect(Object.keys(errors).sort()).toEqual(["address", "category", "donorName", "quantity", "title", "weightKg"]);
  });

  it("rejects bad weights and locations", () => {
    expect(validateListingForm({ ...valid(), weightKg: "-1" }, now).errors.weightKg).toBeDefined();
    expect(validateListingForm({ ...valid(), lat: "200" }, now).errors.lat).toBeDefined();
  });

  it("checks the pickup window and best-before", () => {
    const at = (h: number) => toLocalInput(new Date(now.getTime() + h * 3_600_000));
    expect(validateListingForm({ ...valid(), pickupStart: at(3), pickupEnd: at(2) }, now).errors.pickupEnd).toMatch(/after it starts/);
    expect(validateListingForm({ ...valid(), pickupStart: at(-3), pickupEnd: at(-1) }, now).errors.pickupEnd).toMatch(/future/);
    expect(validateListingForm({ ...valid(), bestBefore: at(-1) }, now).errors.bestBefore).toMatch(/Expired/);
  });
});
