import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test/render";

describe("Listing detail", () => {
  it("explains the safety verdict", () => {
    renderAt("/food/seed-curry");
    expect(screen.getByRole("heading", { level: 1, name: "Vegetable curry trays" })).toBeInTheDocument();
    expect(screen.getByText(/above the 4 °C target/)).toBeInTheDocument();
  });

  it("reserves a pickup and shows it as reserved", async () => {
    renderAt("/food/seed-produce-box");
    await userEvent.click(screen.getByRole("button", { name: "Reserve" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/Add your name/);

    await userEvent.type(screen.getByLabelText("Your name or organization"), "Dartmouth Commons Fridge");
    await userEvent.type(screen.getByLabelText("Phone or email"), "fridge@example.org");
    await userEvent.click(screen.getByRole("button", { name: "Reserve" }));
    expect(screen.getByRole("heading", { name: "Reserved" })).toBeInTheDocument();
  });

  it("handles an unknown id", () => {
    renderAt("/food/nope");
    expect(screen.getByRole("heading", { name: "Listing not found" })).toBeInTheDocument();
  });
});

describe("Temperature log", () => {
  it("updates the safety check when a cold reading is logged", async () => {
    renderAt("/food/seed-curry");
    await userEvent.type(screen.getByLabelText("Temp (°C)"), "3.2");
    await userEvent.click(screen.getByRole("button", { name: "Log" }));
    expect(screen.getByText(/3.2 °C is within the 4 °C target/)).toBeInTheDocument();
  });

  it("rejects an impossible reading", async () => {
    renderAt("/food/seed-curry");
    await userEvent.type(screen.getByLabelText("Temp (°C)"), "300");
    await userEvent.click(screen.getByRole("button", { name: "Log" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/between -40 and 60/);
  });
});
