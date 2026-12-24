import type { NextRequest } from "next/server";
import { guestSessionId } from "@/lib/guest";
import { getGuestSnapshot } from "@/lib/queries";
import type { Order } from "@/lib/menu/types";

export type GuestSnapshot = {
  orders: Order[];
  requests: ("waiter" | "bill")[];
  soldOut: string[];
  canReview: boolean;
  review: { rating: number; comment: string } | null;
};

/** What the guest screen re-fetches whenever a live broadcast says something changed. */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/guest/[token]">) {
  const { token } = await ctx.params;
  const data = await getGuestSnapshot(token, await guestSessionId());
  if (!data) return Response.json({ error: "Unknown table" }, { status: 404 });
  const snapshot: GuestSnapshot = { orders: data.orders, requests: data.requests, soldOut: data.soldOut, canReview: data.canReview, review: data.review };
  return Response.json(snapshot, { headers: { "Cache-Control": "no-store" } });
}
