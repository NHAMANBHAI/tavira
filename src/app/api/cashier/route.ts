import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser, hasStoreRole, resolveActiveStoreId } from "@/lib/auth";
import { getStoreOverview } from "@/services/inventory.service";
import { createPosBill } from "@/services/order.service";

const posSchema = z.object({
  storeId: z.string().optional(),
  customerName: z.string().optional(),
  customerPhone: z.string().optional(),
  paymentMethod: z.enum(["CASH", "UPI", "CARD", "KHATA"]),
  discountInr: z.number().min(0).default(0),
  items: z
    .array(z.object({ storeProductId: z.string().min(1), qty: z.number().positive() }))
    .min(1),
});

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const storeId = resolveActiveStoreId(user, searchParams.get("storeId"));
  if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER", "CASHIER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const overview = await getStoreOverview(storeId);
  if (!overview) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  return NextResponse.json({
    store: overview.store,
    products: overview.products,
    posBills: overview.orders.filter((o) => o.channel === "POS"),
    pickupOrders: overview.orders.filter((o) => o.channel !== "POS" && o.status === "PACKED"),
    khatas: overview.khatas,
  });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = posSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid POS cart payload" }, { status: 400 });
    }

    const storeId = resolveActiveStoreId(user, parsed.data.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER", "MANAGER", "CASHIER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const order = await createPosBill(storeId, user.id, user.name, parsed.data);
    return NextResponse.json(
      {
        order: {
          ...order,
          subtotalInr: Number(order.subtotalInr),
          gstTotalInr: Number(order.gstTotalInr),
          discountInr: Number(order.discountInr),
          totalInr: Number(order.totalInr),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "POS billing failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
