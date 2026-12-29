import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test/render";

describe("Assistant chat", () => {
  it("answers a typed question and a suggestion chip", async () => {
    renderAt("/");
    await userEvent.click(screen.getByRole("button", { name: "Open helper" }));
    const dialog = screen.getByRole("dialog", { name: "FoodLoop helper" });
    await userEvent.type(within(dialog).getByLabelText("Ask the helper"), "How cold should a fridge be?{enter}");
    expect(within(dialog).getByText(/4 °C or colder/)).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole("button", { name: "How do I post food?" }));
    expect(within(dialog).getByRole("link", { name: /Post food/ })).toBeInTheDocument();
  });
});
