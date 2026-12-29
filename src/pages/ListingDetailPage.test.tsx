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

describe("Recipe ideas", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("stays hidden when AI is off", async () => {
    renderAt("/food/seed-sourdough");
    await screen.findByRole("heading", { level: 1 });
    expect(screen.queryByRole("heading", { name: "Recipe ideas" })).not.toBeInTheDocument();
  });

  it("shows three Cohere recipes for the listing", async () => {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
      String(url).endsWith("/status")
        ? new Response(JSON.stringify({ enabled: true }))
        : new Response(
            JSON.stringify({
              recipes: [
                { title: "Bread pudding", uses: ["sourdough", "apples"], steps: ["Cube the bread", "Bake 40 minutes"], minutes: 50 },
                { title: "Panzanella", uses: ["sourdough", "peppers"], steps: ["Toast cubes", "Toss with veg"], minutes: 20 },
                { title: "Croutons", uses: ["sourdough"], steps: ["Cube", "Bake"], minutes: 15 },
              ],
            }),
          ),
    );
    vi.stubGlobal("fetch", fetchMock);
    renderAt("/food/seed-sourdough");
    await userEvent.click(await screen.findByRole("button", { name: "Suggest recipes" }));
    expect(await screen.findByRole("heading", { name: "Bread pudding" })).toBeInTheDocument();
    expect(screen.getByText("About 50 min")).toBeInTheDocument();
    const sent = JSON.parse(String(fetchMock.mock.calls.find((c) => String(c[0]).endsWith("/recipes"))![1]!.body));
    expect(sent.main).toMatch(/Day-old sourdough/);
    expect(sent.others.length).toBeGreaterThan(0);
  });
});
