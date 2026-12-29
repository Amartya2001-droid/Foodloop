import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test/render";

describe("Organizations", () => {
  it("filters the directory by type", async () => {
    renderAt("/organizations");
    expect(screen.getAllByRole("link", { name: /fridge|pantry|shelter/i }).length).toBeGreaterThanOrEqual(4);
    await userEvent.click(screen.getByRole("button", { name: "Shelter" }));
    expect(screen.getByRole("heading", { name: "Quinpool Warm Meal Shelter" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Harbourview Community Fridge" })).not.toBeInTheDocument();
  });

  it("shows an organization with its linked donations", async () => {
    renderAt("/organizations/org-southend-pantry");
    expect(await screen.findByRole("heading", { level: 1, name: "South End Neighbourhood Pantry" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /Linked donations \(2\)/ })).toBeInTheDocument();
  });
});
