import { screen, within } from "@testing-library/react";
import { renderAt } from "@/test/render";

describe("Fridge monitor", () => {
  it("summarizes each partner fridge with a sensor", async () => {
    renderAt("/monitor");
    await screen.findByRole("heading", { name: "Fridge monitor" });
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    const southEnd = screen.getByRole("article", { name: "South End Neighbourhood Pantry" });
    expect(within(southEnd).getByText(/Above 4 °C for about \d+ min/)).toBeInTheDocument();
  });
});
