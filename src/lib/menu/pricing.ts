import { percentOf } from "@/lib/money";
import type { MenuItem, MenuOptionGroup, OptionSnapshot, Selections } from "./types";

export type PricedLine = { unitPrice: number; options: OptionSnapshot[] };

export type PricingError =
  | { code: "unavailable" }
  | { code: "unknown-group"; groupId: string }
  | { code: "unknown-option"; groupId: string; optionId: string }
  | { code: "too-few"; groupId: string; min: number }
  | { code: "too-many"; groupId: string; max: number }
  | { code: "duplicate"; groupId: string };

export type PricingResult = { ok: true; line: PricedLine } | { ok: false; error: PricingError };

/**
 * Validates a guest's choices against the item's option rules and prices the
 * line. Runs on the server for every order, so a tampered request can't skip
 * a required choice or invent a price.
 */
export const priceLine = (
  item: MenuItem,
  groups: Record<string, MenuOptionGroup>,
  selections: Selections,
): PricingResult => {
  if (!item.available) return { ok: false, error: { code: "unavailable" } };

  for (const groupId of Object.keys(selections)) {
    if (!item.groupIds.includes(groupId)) return { ok: false, error: { code: "unknown-group", groupId } };
  }

  const snapshots: OptionSnapshot[] = [];
  let unitPrice = item.price;

  for (const groupId of item.groupIds) {
    const group = groups[groupId];
    if (!group) return { ok: false, error: { code: "unknown-group", groupId } };
    const chosen = selections[groupId] ?? [];

    if (new Set(chosen).size !== chosen.length) return { ok: false, error: { code: "duplicate", groupId } };
    if (chosen.length < group.min) return { ok: false, error: { code: "too-few", groupId, min: group.min } };
    if (chosen.length > group.max) return { ok: false, error: { code: "too-many", groupId, max: group.max } };

    for (const optionId of chosen) {
      const option = group.options.find((candidate) => candidate.id === optionId);
      if (!option) return { ok: false, error: { code: "unknown-option", groupId, optionId } };
      unitPrice += option.price;
      snapshots.push({
        groupEn: group.nameEn,
        groupAr: group.nameAr,
        nameEn: option.nameEn,
        nameAr: option.nameAr,
        price: option.price,
      });
    }
  }

  return { ok: true, line: { unitPrice, options: snapshots } };
};

/** Default choices: the first option of every group that needs one. */
export const defaultSelections = (item: MenuItem, groups: Record<string, MenuOptionGroup>): Selections => {
  const selections: Selections = {};
  for (const groupId of item.groupIds) {
    const group = groups[groupId];
    if (!group || group.min === 0) continue;
    selections[groupId] = group.options.slice(0, group.min).map((option) => option.id);
  }
  return selections;
};

export type Totals = { subtotal: number; service: number; vat: number; total: number };

/** Egyptian receipts charge VAT on the subtotal plus the service charge. */
export const computeTotals = (subtotal: number, servicePct: number, vatPct: number): Totals => {
  const service = percentOf(subtotal, servicePct);
  const vat = percentOf(subtotal + service, vatPct);
  return { subtotal, service, vat, total: subtotal + service + vat };
};
