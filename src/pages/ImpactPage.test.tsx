import { screen } from "@testing-library/react";
import { renderAt } from "@/test/render";

describe("Impact", () => {
  it("totals the collected demo pickups", async () => {
    renderAt("/impact");
    await screen.findByText("Food rescued");
    // Seed: 2.4 + 36 + 20.6 kg collected.
    expect(screen.getByText("Food rescued").nextSibling).toHaveTextContent("59 kg");
    expect(screen.getByText("Meals (estimate)").nextSibling).toHaveTextContent("108");
    expect(screen.getByText("Pickups completed").nextSibling).toHaveTextContent("3");
    expect(screen.getByText(/estimates, not measurements/)).toBeInTheDocument();
  });
});
