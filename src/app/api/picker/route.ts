import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasStoreRole, resolveActiveStoreId } from "@/lib/auth";
import { getStoreOverview } from "@/services/inventory.service";
import { updateStoreOrderStatus } from "@/services/order.service";

const pickerPatchSchema = z.object({
  storeId: z.string().optional(),
  orderId: z.string().min(1),
  action: z.enum([
    "ACCEPT",
    "START_PICKING",
    "MARK_PACKED",
    "TOGGLE_ITEM_UNAVAILABLE",
  ]),
  bagCount: z.number().int().min(1).max(20).optional(),
  orderItemId: z.string().optional(),
  substituteNote: z.string().optional(),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const storeId = resolveActiveStoreId(user, searchParams.get("storeId"));
  if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER", "CASHIER", "PICKER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const overview = await getStoreOverview(storeId);
  if (!overview) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  return NextResponse.json({
    store: overview.store,
    orders: overview.orders.filter(
      (o) =>
        o.channel !== "POS" &&
        ["PLACED", "ACCEPTED", "PICKING", "PACKED"].includes(o.status)
    ),
  });
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = pickerPatchSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid picker update" }, { status: 400 });
    }

    const storeId = resolveActiveStoreId(user, parsed.data.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER", "CASHIER", "PICKER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await updateStoreOrderStatus(storeId, user.id, user.name, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Picker action failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
