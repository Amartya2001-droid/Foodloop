import { screen } from "@testing-library/react";
import { renderAt } from "@/test/render";

describe("Find food", () => {
  it("lists only food that can still be picked up", () => {
    renderAt("/food");
    expect(screen.getByRole("link", { name: "Mixed produce box" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Canned beans and pasta" })).not.toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Blueberry muffins" })).not.toBeInTheDocument();
  });
});

describe("Find food filters", () => {
  it("narrows results by search and dietary tag", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    renderAt("/food");
    await userEvent.type(screen.getByRole("searchbox", { name: /search food/i }), "yogurt");
    expect(screen.getByRole("link", { name: /greek yogurt/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Mixed produce box" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "vegan" }));
    expect(screen.getByText("Nothing matches those filters.")).toBeInTheDocument();
  });
});
