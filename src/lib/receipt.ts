import type { Order, OptionSnapshot } from "@/lib/menu/types";

export type ReceiptLine = { nameEn: string; nameAr: string; options: OptionSnapshot[]; unitPrice: number; qty: number; lineTotal: number };

export type Receipt = {
  tableLabel: string;
  orderNumbers: number[];
  guestNames: string[];
  firstAt: number;
  lines: ReceiptLine[];
  subtotal: number;
  service: number;
  vat: number;
  total: number;
};

/**
 * One receipt for any number of orders from the same table: the same dish with
 * the same options and price becomes one line, and the totals add up.
 */
export const buildReceipt = (orders: Order[]): Receipt | null => {
  const billable = orders.filter((order) => order.status !== "cancelled").sort((a, b) => a.createdAt - b.createdAt);
  const first = billable[0];
  if (!first) return null;

  const lines = new Map<string, ReceiptLine>();
  for (const line of billable.flatMap((order) => order.lines)) {
    const key = JSON.stringify([line.nameEn, line.nameAr, line.unitPrice, line.options.map((option) => [option.nameEn, option.price])]);
    const existing = lines.get(key);
    if (existing) {
      existing.qty += line.qty;
      existing.lineTotal += line.lineTotal;
    } else {
      lines.set(key, { nameEn: line.nameEn, nameAr: line.nameAr, options: line.options, unitPrice: line.unitPrice, qty: line.qty, lineTotal: line.lineTotal });
    }
  }

  const sum = (pick: (order: Order) => number) => billable.reduce((total, order) => total + pick(order), 0);
  return {
    tableLabel: first.tableLabel,
    orderNumbers: billable.map((order) => order.number),
    guestNames: [...new Set(billable.map((order) => order.guestName).filter((name): name is string => !!name))],
    firstAt: first.createdAt,
    lines: [...lines.values()],
    subtotal: sum((order) => order.subtotal),
    service: sum((order) => order.service),
    vat: sum((order) => order.vat),
    total: sum((order) => order.total),
  };
};
