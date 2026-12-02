import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProductsPanel } from "@/components/ProductsPanel";

describe("ProductsPanel", () => {
  it("hides prices until shown and opens a product's SOP", () => {
    render(<ProductsPanel shown={false} />);
    expect(screen.queryByText(/\$888/)).toBeNull();
    fireEvent.click(screen.getByText("NightClerk Shopify 自動化"));
    expect(screen.getByText("怎麼安裝")).toBeTruthy();
    expect(screen.getByText("SBS Toy Shop（白老鼠）", { selector: "p" })).toBeTruthy();
  });
});
