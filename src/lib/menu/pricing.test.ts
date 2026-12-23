import { describe, expect, it } from "vitest";
import { computeTotals, defaultSelections, priceLine } from "./pricing";
import type { MenuItem, MenuOptionGroup } from "./types";

const groups: Record<string, MenuOptionGroup> = {
  size: {
    id: "size",
    nameEn: "Size",
    nameAr: "الحجم",
    min: 1,
    max: 1,
    options: [
      { id: "reg", nameEn: "Regular", nameAr: "عادي", price: 0 },
      { id: "lg", nameEn: "Large", nameAr: "كبير", price: 3000 },
    ],
  },
  dips: {
    id: "dips",
    nameEn: "Dips",
    nameAr: "صوصات",
    min: 0,
    max: 2,
    options: [
      { id: "toum", nameEn: "Toum", nameAr: "ثومية", price: 1500 },
      { id: "chip", nameEn: "Chipotle", nameAr: "شيبوتلي", price: 1500 },
      { id: "honey", nameEn: "Honey mustard", nameAr: "عسل وماسترد", price: 1500 },
    ],
  },
};

const fries: MenuItem = {
  id: "fries",
  categoryId: "sides",
  nameEn: "Fries",
  nameAr: "بطاطس",
  descEn: "",
  descAr: "",
  price: 9500,
  art: null,
  photo: null,
  tint: null,
  tags: [],
  available: true,
  groupIds: ["size", "dips"],
};

describe("priceLine", () => {
  it("adds option prices to the base price", () => {
    const result = priceLine(fries, groups, { size: ["lg"], dips: ["toum", "chip"] });
    expect(result).toEqual({
      ok: true,
      line: expect.objectContaining({ unitPrice: 9500 + 3000 + 1500 + 1500 }),
    });
  });

  it("rejects a missing required choice", () => {
    expect(priceLine(fries, groups, {})).toEqual({ ok: false, error: { code: "too-few", groupId: "size", min: 1 } });
  });

  it("rejects more choices than allowed", () => {
    const result = priceLine(fries, groups, { size: ["reg"], dips: ["toum", "chip", "honey"] });
    expect(result).toEqual({ ok: false, error: { code: "too-many", groupId: "dips", max: 2 } });
  });

  it("rejects options and groups that don't belong to the item", () => {
    expect(priceLine(fries, groups, { size: ["xl"] }).ok).toBe(false);
    expect(priceLine(fries, groups, { size: ["reg"], sauce: ["x"] }).ok).toBe(false);
  });

  it("rejects the same option twice, so a price can't be doubled", () => {
    expect(priceLine(fries, groups, { size: ["reg"], dips: ["toum", "toum"] })).toEqual({
      ok: false,
      error: { code: "duplicate", groupId: "dips" },
    });
  });

  it("rejects sold-out items", () => {
    expect(priceLine({ ...fries, available: false }, groups, { size: ["reg"] }).ok).toBe(false);
  });
});

describe("defaultSelections", () => {
  it("pre-selects only required groups", () => {
    expect(defaultSelections(fries, groups)).toEqual({ size: ["reg"] });
  });
});

describe("computeTotals", () => {
  it("charges VAT on subtotal plus service", () => {
    expect(computeTotals(100_00, 12, 14)).toEqual({ subtotal: 10000, service: 1200, vat: 1568, total: 12768 });
  });
});
