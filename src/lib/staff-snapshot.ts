import "server-only";
import type { Order, ServiceRequest } from "@/lib/menu/types";
import { getLiveOrders, getOpenRequests, getSoldOut, getTables } from "@/lib/queries";

export type StaffSnapshot = {
  restaurantId: string;
  orders: Order[];
  requests: ServiceRequest[];
  soldOut: string[];
  tables: { id: string; label: string; zone: string; seats: number }[];
  now: number;
};

/** Everything the kitchen and floor screens show for one restaurant. */
export const loadStaffSnapshot = async (restaurantId: string, now: number): Promise<StaffSnapshot> => {
  const [orders, requests, soldOut, tables] = await Promise.all([
    getLiveOrders(restaurantId),
    getOpenRequests(restaurantId),
    getSoldOut(restaurantId),
    getTables(restaurantId),
  ]);
  return {
    restaurantId,
    orders,
    requests,
    soldOut,
    tables: tables.map(({ id, label, zone, seats }) => ({ id, label, zone, seats })),
    now,
  };
};
