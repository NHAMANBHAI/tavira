import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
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
  if (!storeId || !hasStoreRole(user, storeId, ["OWNER"])) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [overview, erp, masterProducts] = await Promise.all([
    getStoreOverview(storeId),
    getErpData(storeId),
    prisma.masterProduct.findMany({ where: { isActive: true }, orderBy: { name: "asc" } }),
  ]);

  if (!overview) return NextResponse.json({ error: "Store not found" }, { status: 404 });

  const branches = await prisma.store.findMany({
    where: { ownerId: overview.store.ownerId },
    select: { id: true, name: true, slug: true, city: true },
  });

  return NextResponse.json({
    ...overview,
    branches,
    erp,
    masterProducts: masterProducts.map((m) => ({
      ...m,
      mrpInr: Number(m.mrpInr),
      gstRate: Number(m.gstRate),
    })),
  });
}

const ownerPostSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("SAVE_PRODUCT"),
    storeId: z.string().optional(),
    masterProductId: z.string().optional().nullable(),
    barcode: z.string().min(3),
    name: z.string().min(2),
    category: z.string().min(2),
    unit: z.string().min(1),
    aisle: z.string().default("A1"),
    mrpInr: z.number().positive(),
    sellingPriceInr: z.number().positive(),
    costPriceInr: z.number().nonnegative(),
    gstRate: z.number().min(0).max(28).default(5),
    stockQty: z.number().min(0).default(0),
    reorderLevel: z.number().min(0).default(10),
  }),
  z.object({
    type: z.literal("CREATE_SUPPLIER"),
    storeId: z.string().optional(),
    name: z.string().min(2),
    phone: z.string().min(8),
    gstin: z.string().optional(),
  }),
  z.object({
    type: z.literal("CREATE_PO"),
    storeId: z.string().optional(),
    supplierId: z.string().min(1),
    storeProductId: z.string().min(1),
    qty: z.number().positive(),
    unitCostInr: z.number().positive(),
  }),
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
  }),
  z.object({
    type: z.literal("ADD_STAFF"),
    storeId: z.string().optional(),
    name: z.string().min(2),
    phone: z.string().min(8),
    role: z.enum(["MANAGER", "CASHIER", "PICKER", "RIDER"]),
  }),
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const parsed = ownerPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid owner request" }, { status: 400 });
    }

    const d = parsed.data;
    const storeId = resolveActiveStoreId(user, d.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const store = await prisma.store.findUnique({ where: { id: storeId } });
    if (!store) return NextResponse.json({ error: "Store not found" }, { status: 404 });

    if (d.type === "SAVE_PRODUCT") {
      await prisma.storeProduct.upsert({
        where: { storeId_barcode: { storeId, barcode: d.barcode.trim() } },
        update: {
          name: d.name,
          category: d.category,
          unit: d.unit,
          aisle: d.aisle,
          mrpInr: d.mrpInr,
          sellingPriceInr: d.sellingPriceInr,
          costPriceInr: d.costPriceInr,
          gstRate: d.gstRate,
          stockQty: d.stockQty,
          reorderLevel: d.reorderLevel,
        },
        create: {
          storeId,
          masterProductId: d.masterProductId ?? null,
          barcode: d.barcode.trim(),
          name: d.name,
          category: d.category,
          unit: d.unit,
          aisle: d.aisle,
          mrpInr: d.mrpInr,
          sellingPriceInr: d.sellingPriceInr,
          costPriceInr: d.costPriceInr,
          gstRate: d.gstRate,
          stockQty: d.stockQty,
          reorderLevel: d.reorderLevel,
        },
      });
    } else if (d.type === "CREATE_SUPPLIER") {
      await prisma.supplier.create({
        data: {
          ownerId: store.ownerId,
          name: d.name,
          phone: d.phone,
          gstin: d.gstin || null,
        },
      });
    } else if (d.type === "CREATE_PO") {
      const product = await prisma.storeProduct.findFirst({
        where: { id: d.storeProductId, storeId },
      });
      if (!product) return NextResponse.json({ error: "Product not found" }, { status: 404 });
      await prisma.purchaseOrder.create({
        data: {
          ownerId: store.ownerId,
          storeId,
          supplierId: d.supplierId,
          poNumber: `PO-${Date.now().toString().slice(-6)}`,
          status: "ORDERED",
          totalCostInr: Number((d.qty * d.unitCostInr).toFixed(2)),
          items: {
            create: [
              {
                storeProductId: product.id,
                productName: product.name,
                qty: d.qty,
                unitCostInr: d.unitCostInr,
              },
            ],
          },
        },
      });
    } else if (d.type === "RECEIVE_PO") {
      await receivePurchaseOrderGrn(storeId, user.id, user.name, d.purchaseOrderId);
    } else if (d.type === "SETTLE_RIDER_COD") {
      await settleRiderCod(storeId, user.id, d.riderUserId, d.amountInr);
    } else if (d.type === "ADD_STAFF") {
      const passwordHash = await bcrypt.hash("password123", 10);
      const staffUser = await prisma.user.upsert({
        where: { phone: d.phone.trim() },
        update: { name: d.name.trim() },
        create: { name: d.name.trim(), phone: d.phone.trim(), passwordHash },
      });
      await prisma.storeMembership.upsert({
        where: {
          userId_ownerId_storeId_role: {
            userId: staffUser.id,
            ownerId: store.ownerId,
            storeId: store.id,
            role: d.role,
          },
        },
        update: { isActive: true },
        create: {
          userId: staffUser.id,
          ownerId: store.ownerId,
          storeId: store.id,
          role: d.role,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Owner action failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  try {
    const body = await request.json();
    const storeId = resolveActiveStoreId(user, body.storeId);
    if (!storeId || !hasStoreRole(user, storeId, ["OWNER"])) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    await updateStoreOrderStatus(storeId, user.id, user.name, body);
    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Order update failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
