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

describe("Assistant chat scrolling", () => {
  it("survives browsers whose scrollIntoView returns a Promise", async () => {
    const original = Element.prototype.scrollIntoView;
    Element.prototype.scrollIntoView = () => Promise.resolve() as unknown as void;
    try {
      renderAt("/");
      await userEvent.click(screen.getByRole("button", { name: "Open helper" }));
      await userEvent.click(screen.getByRole("button", { name: "What's available now?" }));
      expect(screen.getByRole("dialog", { name: "FoodLoop helper" })).toHaveTextContent(/listings are ready now/);
    } finally {
      Element.prototype.scrollIntoView = original;
    }
  });
});

describe("Assistant chat with Cohere", () => {
  afterEach(async () => {
    vi.unstubAllGlobals();
    (await import("@/ai/client")).resetAiStatus();
  });

  function stubProxy(chat: () => Response) {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => (String(url).endsWith("/status") ? new Response(JSON.stringify({ enabled: true })) : chat()));
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  }

  it("shows a grounded answer with cited listings as links", async () => {
    const text = "The vegetable curry trays are vegan and halal.";
    const fetchMock = stubProxy(() =>
      new Response(JSON.stringify({ text, citations: [{ start: 4, end: 25, text: "vegetable curry trays", sources: ["seed-curry"] }] })),
    );
    renderAt("/");
    await userEvent.click(screen.getByRole("button", { name: "Open helper" }));
    const dialog = screen.getByRole("dialog", { name: "FoodLoop helper" });
    expect(await within(dialog).findByText(/Powered by Cohere/)).toBeInTheDocument();
    await userEvent.type(within(dialog).getByLabelText("Ask the helper"), "Anything halal?{enter}");

    expect(await within(dialog).findByText("vegetable curry trays", { selector: "mark" })).toBeInTheDocument();
    expect(within(within(dialog).getByLabelText("Sources")).getByRole("link", { name: "Vegetable curry trays" })).toHaveAttribute("href", "/food/seed-curry");

    const body = JSON.parse(String(fetchMock.mock.calls.find((c) => String(c[0]).endsWith("/chat"))![1]!.body));
    expect(body.messages).toEqual([{ role: "user", content: "Anything halal?" }]);
    expect(body.documents.some((d: { id: string }) => d.id === "seed-curry")).toBe(true);
  });

  it("falls back to the built-in answer when Cohere fails", async () => {
    stubProxy(() => new Response(JSON.stringify({ error: "busy" }), { status: 502 }));
    renderAt("/");
    await userEvent.click(screen.getByRole("button", { name: "Open helper" }));
    const dialog = screen.getByRole("dialog", { name: "FoodLoop helper" });
    await within(dialog).findByText(/Powered by Cohere/);
    await userEvent.click(within(dialog).getByRole("button", { name: "How cold should a fridge be?" }));
    expect(await within(dialog).findByText(/built-in answer/)).toBeInTheDocument();
    expect(within(dialog).getByText(/4 °C or colder/)).toBeInTheDocument();
  });
});
