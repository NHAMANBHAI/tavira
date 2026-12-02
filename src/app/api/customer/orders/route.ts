import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { createCustomerNfcOrder } from "@/services/order.service";

const createOrderSchema = z.object({
  storeSlug: z.string().min(1),
  customerName: z.string().min(2),
  customerPhone: z.string().min(8),
  deliveryAddress: z.string().min(4),
  paymentMethod: z.enum(["UPI", "CASH"]),
  nfcTagCode: z.string().optional().nullable(),
  notes: z.string().optional(),
  items: z
    .array(z.object({ storeProductId: z.string().min(1), qty: z.number().positive() }))
    .min(1),
});

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const phone = searchParams.get("phone")?.trim();
    const orderNumber = searchParams.get("orderNumber")?.trim();

    if (!phone && !orderNumber) {
      return NextResponse.json({ error: "Provide phone or orderNumber" }, { status: 400 });
    }

    const orders = await prisma.order.findMany({
      where: {
        ...(phone ? { customerPhone: phone } : {}),
        ...(orderNumber ? { orderNumber } : {}),
      },
      include: {
        store: { select: { name: true, slug: true, phone: true } },
        items: true,
        rider: { select: { name: true, phone: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 20,
    });

    return NextResponse.json({
      orders: orders.map((o) => ({
        ...o,
        subtotalInr: Number(o.subtotalInr),
        gstTotalInr: Number(o.gstTotalInr),
        deliveryFeeInr: Number(o.deliveryFeeInr),
        totalInr: Number(o.totalInr),
        items: o.items.map((it) => ({
          ...it,
          qty: Number(it.qty),
          unitPriceInr: Number(it.unitPriceInr),
          lineTotalInr: Number(it.lineTotalInr),
        })),
      })),
    });
  } catch (err) {
    console.error("Customer order lookup error:", err);
    return NextResponse.json({ error: "Failed to load orders" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = createOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Please fill all required customer and cart fields" },
        { status: 400 }
      );
    }

    const order = await createCustomerNfcOrder(parsed.data);
    return NextResponse.json(
      {
        order: {
          ...order,
          subtotalInr: Number(order.subtotalInr),
          gstTotalInr: Number(order.gstTotalInr),
          deliveryFeeInr: Number(order.deliveryFeeInr),
          totalInr: Number(order.totalInr),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not place order";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
