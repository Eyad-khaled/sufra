import { describe, expect, it } from "vitest";
import type { Order, OrderLine } from "@/lib/menu/types";
import { buildReceipt } from "./receipt";

const line = (nameEn: string, qty: number, unitPrice: number, options: OrderLine["options"] = []): OrderLine => ({
  id: `${nameEn}-${qty}-${Math.random()}`,
  nameEn,
  nameAr: nameEn,
  qty,
  unitPrice,
  lineTotal: qty * unitPrice,
  options,
  note: "",
});

const order = (number: number, createdAt: number, lines: OrderLine[], status: Order["status"] = "served", guestName: string | null = null): Order => {
  const subtotal = lines.reduce((sum, entry) => sum + entry.lineTotal, 0);
  return {
    id: `o${number}`,
    number,
    status,
    tableId: "t1",
    tableLabel: "4",
    guestName,
    guestPhone: null,
    note: "",
    subtotal,
    service: subtotal / 10,
    vat: subtotal / 5,
    total: subtotal + subtotal / 10 + subtotal / 5,
    paid: false,
    createdAt,
    updatedAt: createdAt,
    lines,
  };
};

const cheese = [{ groupEn: "Extra", groupAr: "إضافة", nameEn: "Cheese", nameAr: "جبنة", price: 2000 }];

describe("buildReceipt", () => {
  it("returns null when there is nothing to bill", () => {
    expect(buildReceipt([])).toBeNull();
    expect(buildReceipt([order(1, 1, [line("Cola", 1, 3000)], "cancelled")])).toBeNull();
  });

  it("merges two orders from one table into one receipt", () => {
    const receipt = buildReceipt([
      order(8, 200, [line("Burger", 1, 20000), line("Cola", 2, 3000)], "served", "Mona"),
      order(5, 100, [line("Burger", 2, 20000), line("Burger", 1, 22000, cheese)], "served", "Ali"),
    ])!;
    expect(receipt.orderNumbers).toEqual([5, 8]);
    expect(receipt.guestNames).toEqual(["Ali", "Mona"]);
    expect(receipt.firstAt).toBe(100);
    expect(receipt.lines.map((entry) => [entry.nameEn, entry.qty, entry.lineTotal, entry.options.length])).toEqual([
      ["Burger", 3, 60000, 0],
      ["Burger", 1, 22000, 1],
      ["Cola", 2, 6000, 0],
    ]);
    expect(receipt.subtotal).toBe(88000);
    expect(receipt.total).toBe(88000 + 8800 + 17600);
  });

  it("leaves cancelled orders off", () => {
    const receipt = buildReceipt([order(1, 1, [line("Cola", 1, 3000)]), order(2, 2, [line("Fries", 1, 5000)], "cancelled")])!;
    expect(receipt.orderNumbers).toEqual([1]);
    expect(receipt.subtotal).toBe(3000);
  });
});
