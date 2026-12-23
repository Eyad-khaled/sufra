"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { computeTotals, priceLine } from "@/lib/menu/pricing";
import type { CartLine, Menu, RestaurantPublic, Selections } from "@/lib/menu/types";

const lineKey = (itemId: string, selections: Selections, note: string) => {
  const normalised = Object.keys(selections)
    .sort()
    .map((groupId) => `${groupId}:${[...(selections[groupId] ?? [])].sort().join(",")}`)
    .join("|");
  return `${itemId}#${normalised}#${note.trim()}`;
};

const storageKey = (token: string) => `sufra:cart:${token}`;

/** Cart kept per table in localStorage, so a reload or a locked phone doesn't lose it. */
export const useCart = (token: string, menu: Menu, restaurant: RestaurantPublic, persist: boolean) => {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (!persist) return;
    try {
      const saved = window.localStorage.getItem(storageKey(token));
      // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrating from storage after mount
      if (saved) setLines(JSON.parse(saved) as CartLine[]);
    } catch {
      /* corrupted storage: start empty */
    }
    setLoaded(true);
  }, [token, persist]);

  useEffect(() => {
    if (!persist || !loaded) return;
    window.localStorage.setItem(storageKey(token), JSON.stringify(lines));
  }, [lines, token, persist, loaded]);

  const itemsById = useMemo(() => new Map(menu.items.map((item) => [item.id, item])), [menu.items]);

  /** Lines whose item vanished from the menu are dropped; prices are always recomputed. */
  const priced = useMemo(
    () =>
      lines.flatMap((line) => {
        const item = itemsById.get(line.itemId);
        if (!item) return [];
        const result = priceLine({ ...item, available: true }, menu.groups, line.selections);
        if (!result.ok) return [];
        return [{ line, item, unitPrice: result.line.unitPrice, options: result.line.options, soldOut: !item.available }];
      }),
    [lines, itemsById, menu.groups],
  );

  const subtotal = priced.reduce((sum, entry) => sum + entry.unitPrice * entry.line.qty, 0);
  const totals = computeTotals(subtotal, restaurant.servicePct, restaurant.vatPct);
  const count = priced.reduce((sum, entry) => sum + entry.line.qty, 0);

  const add = useCallback((itemId: string, qty: number, selections: Selections, note: string) => {
    const key = lineKey(itemId, selections, note);
    setLines((current) => {
      const existing = current.find((line) => line.key === key);
      if (existing) return current.map((line) => (line.key === key ? { ...line, qty: Math.min(20, line.qty + qty) } : line));
      return [...current, { key, itemId, qty, selections, note: note.trim() }];
    });
  }, []);

  const setQty = useCallback((key: string, qty: number) => {
    setLines((current) => (qty <= 0 ? current.filter((line) => line.key !== key) : current.map((line) => (line.key === key ? { ...line, qty: Math.min(20, qty) } : line))));
  }, []);

  const removeItems = useCallback((itemIds: string[]) => {
    setLines((current) => current.filter((line) => !itemIds.includes(line.itemId)));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  return { lines: priced, totals, count, add, setQty, removeItems, clear };
};

export type Cart = ReturnType<typeof useCart>;
