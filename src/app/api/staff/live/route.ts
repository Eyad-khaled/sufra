import { staffForApi } from "@/lib/auth/session";
import { loadStaffSnapshot } from "@/lib/staff-snapshot";

export type { StaffSnapshot } from "@/lib/staff-snapshot";

export async function GET() {
  const staff = await staffForApi(["owner", "manager", "kitchen", "waiter"]);
  if (!staff) return Response.json({ error: "Unauthorized" }, { status: 401 });
  return Response.json(await loadStaffSnapshot(staff.membership.restaurantId, Date.now()), { headers: { "Cache-Control": "no-store" } });
}
