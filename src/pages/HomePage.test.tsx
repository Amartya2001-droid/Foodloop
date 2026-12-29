import { screen } from "@testing-library/react";
import { renderAt } from "@/test/render";

describe("Home page", () => {
  it("introduces FoodLoop and shows food closing soonest", () => {
    renderAt("/");
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/shouldn.t end up in the bin/i);
    expect(screen.getByRole("heading", { name: "How FoodLoop works" })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /sourdough|curry|produce|yogurt/i }).length).toBe(3);
  });
});
