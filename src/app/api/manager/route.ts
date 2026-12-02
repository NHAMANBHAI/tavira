import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser, hasStoreRole, resolveActiveStoreId } from "@/lib/auth";
import {
  getErpData,
  getStoreOverview,
  receivePurchaseOrderGrn,
  settleRiderCod,
} from "@/services/inventory.service";
import { updateStoreOrderStatus } from "@/services/order.service";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const storeId = resolveActiveStoreId(user, searchParams.get("storeId"));
  if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [overview, erp] = await Promise.all([getStoreOverview(storeId), getErpData(storeId)]);
  if (!overview) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  return NextResponse.json({ ...overview, erp });
}

const managerActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("RECEIVE_PO"),
    storeId: z.string().optional(),
    purchaseOrderId: z.string().min(1),
  }),
  z.object({
    type: z.literal("SETTLE_RIDER_COD"),
    storeId: z.string().optional(),
    riderUserId: z.string().min(1),
    amountInr: z.number().positive(),
    note: z.string().optional(),
  }),
  z.object({
    type: z.literal("ADJUST_STOCK"),
    storeId: z.string().optional(),
    storeProductId: z.string().min(1),
    stockQty: z.number().min(0),
  }),
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = managerActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid manager action" }, { status: 400 });
    }

    const storeId = resolveActiveStoreId(user, parsed.data.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (parsed.data.type === "RECEIVE_PO") {
      await receivePurchaseOrderGrn(storeId, user.id, user.name, parsed.data.purchaseOrderId);
    } else if (parsed.data.type === "SETTLE_RIDER_COD") {
      await settleRiderCod(
        storeId,
        user.id,
        parsed.data.riderUserId,
        parsed.data.amountInr,
        parsed.data.note
      );
    } else if (parsed.data.type === "ADJUST_STOCK") {
      await prisma.storeProduct.update({
        where: { id: parsed.data.storeProductId },
        data: { stockQty: parsed.data.stockQty },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Manager action failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const storeId = resolveActiveStoreId(user, body.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await updateStoreOrderStatus(storeId, user.id, user.name, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Order update failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
