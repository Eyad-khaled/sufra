"use client";

import { useRouter } from "next/navigation";
import { useLive } from "@/lib/use-live";
import { LiveBadge } from "@/components/staff/StaffBar";

/** Re-renders the server page whenever an order or request changes. */
export const LiveRefresh = ({ restaurantId }: { restaurantId: string }) => {
  const router = useRouter();
  const status = useLive({ kind: "restaurant", restaurantId }, () => router.refresh());
  return <LiveBadge status={status} tone="light" />;
};
