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

describe("Find food filters", () => {
  it("narrows results by search and dietary tag", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    renderAt("/food");
    await userEvent.type(screen.getByRole("searchbox", { name: /search food/i }), "yogurt");
    expect(screen.getByRole("link", { name: /greek yogurt/i })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Mixed produce box" })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "vegan" }));
    expect(screen.getByText("Nothing matches those filters.")).toBeInTheDocument();
  });
});

vi.mock("@/components/FoodMap", () => ({
  default: ({ listings }: { listings: unknown[] }) => <div data-testid="food-map">{listings.length} pins</div>,
}));

describe("Find food map", () => {
  it("switches to the map view with the filtered listings", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    renderAt("/food");
    await userEvent.click(screen.getByRole("tab", { name: "Map" }));
    expect(await screen.findByTestId("food-map")).toHaveTextContent("4 pins");
  });
});

describe("Describe what you need", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("ranks listings offline by keywords when AI is off", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    renderAt("/food");
    await userEvent.type(screen.getByRole("textbox", { name: "Describe what you need" }), "halal vegan dinner");
    await userEvent.click(screen.getByRole("button", { name: "Find matches" }));
    expect(await screen.findByText(/Best matches for/)).toBeInTheDocument();
    expect(screen.getByText("Keyword matching (AI off)")).toBeInTheDocument();
    const first = screen.getAllByRole("listitem")[0];
    expect(first).toHaveTextContent("Vegetable curry trays");
  });

  it("uses Cohere Rerank order and scores when AI is on", async () => {
    const { default: userEvent } = await import("@testing-library/user-event");
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) =>
        String(url).endsWith("/status")
          ? new Response(JSON.stringify({ enabled: true }))
          : new Response(JSON.stringify({ results: [{ index: 3, score: 0.87 }] })),
      ),
    );
    renderAt("/food");
    expect(await screen.findByText("Ranked by Cohere Rerank")).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Food that keeps for a week" }));
    expect(await screen.findByText("87%")).toBeInTheDocument();
  });
});
