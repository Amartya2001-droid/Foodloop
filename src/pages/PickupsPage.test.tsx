import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test/render";

describe("Pickups", () => {
  it("moves a reserved pickup to collected", async () => {
    renderAt("/pickups");
    expect(screen.getByRole("heading", { name: "Upcoming (1)" })).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Mark Canned beans and pasta collected" }));
    expect(screen.getByRole("heading", { name: "Upcoming (0)" })).toBeInTheDocument();
    const collected = screen.getByRole("heading", { name: /Collected \(\d+\)/ }).closest("section")!;
    expect(within(collected).getByText("Canned beans and pasta")).toBeInTheDocument();
  });

  it("cancelling makes the food available again", async () => {
    renderAt("/pickups");
    await userEvent.click(screen.getByRole("button", { name: "Cancel pickup of Canned beans and pasta" }));
    expect(screen.getByText(/No reserved pickups/)).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem("foodloop:v1")!).listings.find((l: { id: string }) => l.id === "seed-pantry").status).toBe("available");
  });
});
