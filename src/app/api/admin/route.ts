import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getSessionUser } from "@/lib/auth";
import { createOwnerWithStore, getPlatformOverview } from "@/services/platform.service";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.platformRole !== "SUPER_ADMIN" && user.platformRole !== "PLATFORM_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const overview = await getPlatformOverview();
  return NextResponse.json(overview);
}

const adminActionSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("CREATE_OWNER"),
    businessName: z.string().min(2),
    ownerName: z.string().min(2),
    ownerPhone: z.string().min(8),
    gstin: z.string().optional(),
    planId: z.string().min(1),
    storeName: z.string().min(2),
    city: z.string().min(2),
    address: z.string().min(4),
    pincode: z.string().min(4),
  }),
  z.object({
    type: z.literal("CREATE_NFC_TAG"),
    code: z.string().min(3),
    label: z.string().min(2),
    tagType: z.enum(["STORE_FRONT", "FRIDGE_MAGNET", "SHELF", "COUNTER"]),
    storeId: z.string().optional().nullable(),
  }),
  z.object({
    type: z.literal("ASSIGN_NFC_TAG"),
    tagId: z.string().min(1),
    storeId: z.string().min(1),
  }),
  z.object({
    type: z.literal("CREATE_MASTER_PRODUCT"),
    barcode: z.string().min(3),
    name: z.string().min(2),
    brand: z.string().min(1),
    category: z.string().min(2),
    unit: z.string().min(1),
    gstRate: z.number().min(0).max(28),
    mrpInr: z.number().positive(),
  }),
]);

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (user.platformRole !== "SUPER_ADMIN" && user.platformRole !== "PLATFORM_ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = adminActionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid admin action" }, { status: 400 });
    }

    const a = parsed.data;
    if (a.type === "CREATE_OWNER") {
      await createOwnerWithStore(a);
    } else if (a.type === "CREATE_NFC_TAG") {
      let ownerId: string | null = null;
      if (a.storeId) {
        const s = await prisma.store.findUnique({ where: { id: a.storeId } });
        ownerId = s?.ownerId ?? null;
      }
      await prisma.nfcTag.create({
        data: {
          code: a.code.trim().toUpperCase(),
          label: a.label.trim(),
          tagType: a.tagType,
          storeId: a.storeId || null,
          ownerId,
        },
      });
    } else if (a.type === "ASSIGN_NFC_TAG") {
      const s = await prisma.store.findUnique({ where: { id: a.storeId } });
      if (!s) return NextResponse.json({ error: "Store not found" }, { status: 404 });
      await prisma.nfcTag.update({
        where: { id: a.tagId },
        data: { storeId: s.id, ownerId: s.ownerId },
      });
    } else if (a.type === "CREATE_MASTER_PRODUCT") {
      await prisma.masterProduct.create({
        data: {
          barcode: a.barcode.trim(),
          name: a.name.trim(),
          brand: a.brand.trim(),
          category: a.category.trim(),
          unit: a.unit.trim(),
          gstRate: a.gstRate,
          mrpInr: a.mrpInr,
        },
      });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Admin action failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
