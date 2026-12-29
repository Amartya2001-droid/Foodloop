import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test/render";

describe("App shell", () => {
  it("shows the main navigation", () => {
    renderAt("/");
    const nav = screen.getByRole("navigation", { name: "Main" });
    expect(nav).toHaveTextContent("Find food");
    expect(nav).toHaveTextContent("Impact");
  });

  it("opens the mobile menu", async () => {
    renderAt("/");
    await userEvent.click(screen.getByRole("button", { name: "Open menu" }));
    expect(screen.getByRole("navigation", { name: "Mobile" })).toBeInTheDocument();
  });
});

describe("App routes", () => {
  it("shows a friendly 404", () => {
    renderAt("/nowhere");
    expect(screen.getByRole("heading", { name: /went off the menu/ })).toBeInTheDocument();
  });

  it("resets the demo data after confirmation", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    localStorage.setItem("foodloop:v1", JSON.stringify({ version: 1, listings: [], organizations: [] }));
    renderAt("/food");
    expect(screen.getByText(/No food is available/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Reset demo data" }));
    expect(screen.getByRole("link", { name: "Mixed produce box" })).toBeInTheDocument();
  });
});
