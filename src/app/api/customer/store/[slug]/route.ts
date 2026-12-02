import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await params;
    const store = await prisma.store.findUnique({
      where: { slug },
      include: {
        owner: { select: { id: true, businessName: true, status: true } },
        products: {
          where: { isActive: true },
          orderBy: [{ category: "asc" }, { name: "asc" }],
        },
      },
    });

    if (!store || store.owner.status !== "ACTIVE") {
      return NextResponse.json({ error: "Store not found or inactive" }, { status: 404 });
    }

    return NextResponse.json({
      store: {
        id: store.id,
        name: store.name,
        slug: store.slug,
        address: store.address,
        city: store.city,
        pincode: store.pincode,
        phone: store.phone,
        upiId: store.upiId,
        isOpen: store.isOpen,
        deliveryFeeInr: Number(store.deliveryFeeInr),
        freeDeliveryAboveInr: Number(store.freeDeliveryAboveInr),
        businessName: store.owner.businessName,
      },
      products: store.products.map((p) => {
        const availableQty = Math.max(0, Number(p.stockQty) - Number(p.reservedQty));
        return {
          id: p.id,
          barcode: p.barcode,
          name: p.name,
          category: p.category,
          unit: p.unit,
          aisle: p.aisle,
          mrpInr: Number(p.mrpInr),
          sellingPriceInr: Number(p.sellingPriceInr),
          gstRate: Number(p.gstRate),
          availableQty,
          inStock: availableQty > 0,
        };
      }),
    });
  } catch (err) {
    console.error("Customer store catalog error:", err);
    return NextResponse.json({ error: "Failed to load store" }, { status: 500 });
  }
}
