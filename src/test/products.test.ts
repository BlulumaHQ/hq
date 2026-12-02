import { describe, expect, it } from "vitest";
import { PRODUCTS } from "@/data/products";

describe("產品庫", () => {
  it("every product has a pitch, a way to sell, install steps and a next step", () => {
    for (const p of PRODUCTS) {
      expect(p.pitch, p.id).not.toBe("");
      expect(p.sell.length, p.id).toBeGreaterThan(0);
      expect(p.install.length, p.id).toBeGreaterThan(0);
      expect(p.next, p.id).not.toBe("");
    }
  });

  it("ids are unique", () => {
    const ids = PRODUCTS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("never writes 起 / from before a price", () => {
    for (const p of PRODUCTS) {
      const text = `${p.price.setup ?? ""} ${p.price.monthly ?? ""}`;
      expect(text, p.id).not.toMatch(/起|from/i);
    }
  });
});
