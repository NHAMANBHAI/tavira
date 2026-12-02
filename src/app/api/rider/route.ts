import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasStoreRole, resolveActiveStoreId } from "@/lib/auth";
import { getStoreOverview } from "@/services/inventory.service";
import { updateStoreOrderStatus } from "@/services/order.service";

const riderPatchSchema = z.object({
  storeId: z.string().optional(),
  orderId: z.string().min(1),
  action: z.enum(["ASSIGN_RIDER", "MARK_DELIVERED"]),
  deliveryOtp: z.string().optional(),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const storeId = resolveActiveStoreId(user, searchParams.get("storeId"));
  if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER", "RIDER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const overview = await getStoreOverview(storeId);
  if (!overview) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  const trips = overview.orders.filter(
    (o) =>
      o.channel !== "POS" &&
      ["PACKED", "OUT_FOR_DELIVERY", "DELIVERED"].includes(o.status) &&
      (!o.riderUserId || o.riderUserId === user.id || user.platformRole !== "NONE")
  );

  const codPendingInr = overview.orders
    .filter((o) => o.riderUserId === user.id && o.paymentStatus === "COD_COLLECTED")
    .reduce((sum, o) => sum + o.totalInr, 0);

  return NextResponse.json({
    store: overview.store,
    trips,
    codPendingInr,
    settlements: overview.settlements.filter((s) => s.riderUserId === user.id),
  });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = riderPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid rider action" }, { status: 400 });
    }

    const storeId = resolveActiveStoreId(user, parsed.data.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER", "RIDER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await updateStoreOrderStatus(storeId, user.id, user.name, {
      orderId: parsed.data.orderId,
      action: parsed.data.action,
      riderUserId: user.id,
      deliveryOtp: parsed.data.deliveryOtp,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Rider action failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
