import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderAt } from "@/test/render";

describe("Post food", () => {
  it("shows errors for an empty form", async () => {
    renderAt("/post");
    await userEvent.click(screen.getByRole("button", { name: "Post listing" }));
    expect(screen.getByText("Title is required.")).toBeInTheDocument();
    expect(screen.getByText("Choose a category.")).toBeInTheDocument();
    expect(screen.getByLabelText("Title")).toHaveAttribute("aria-invalid", "true");
  });

  it("fills the address from a partner organization and posts", async () => {
    renderAt("/post");
    await userEvent.type(screen.getByLabelText("Title"), "Leftover lasagna");
    await userEvent.selectOptions(screen.getByLabelText("Category"), "prepared");
    await userEvent.type(screen.getByLabelText("Quantity"), "2 pans");
    await userEvent.type(screen.getByLabelText("Approx. weight (kg)"), "5");
    await userEvent.click(screen.getByLabelText("Refrigerated"));
    await userEvent.type(screen.getByLabelText("Donor name"), "Test Kitchen");
    await userEvent.selectOptions(screen.getByLabelText("Drop-off partner (optional)"), "org-harbourview-fridge");
    expect(screen.getByLabelText("Pickup address")).toHaveValue("2100 Gottingen St, Halifax, NS");

    await userEvent.click(screen.getByRole("button", { name: "Post listing" }));
    const saved = JSON.parse(localStorage.getItem("foodloop:v1")!);
    expect(saved.listings[0]).toMatchObject({ title: "Leftover lasagna", storage: "fridge", organizationId: "org-harbourview-fridge" });
  });
});

