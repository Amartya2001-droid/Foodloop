import { render, screen } from "@testing-library/react";
import App from "./App";

describe("App", () => {
  it("renders the FoodLoop name", () => {
    render(<App />);
    expect(screen.getByRole("heading", { name: /foodloop/i })).toBeInTheDocument();
  });
});
