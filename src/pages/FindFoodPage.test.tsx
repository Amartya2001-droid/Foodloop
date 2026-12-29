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
