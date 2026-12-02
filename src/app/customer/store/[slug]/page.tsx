import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StorefrontClient } from "@/components/customer/StorefrontClient";

export const dynamic = "force-dynamic";

export default async function CustomerStorePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tag?: string; category?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  const store = await prisma.store.findUnique({
    where: { slug },
    include: {
      owner: { select: { businessName: true, status: true } },
      products: {
        where: { isActive: true },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      },
    },
  });

  if (!store || store.owner.status !== "ACTIVE") {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm">
          <h1 className="text-xl font-semibold mb-2">Store Unavailable</h1>
          <Link
            href="/"
            className="inline-block px-4 py-2 bg-emerald-600 text-white rounded-lg text-sm font-medium"
          >
            Go Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <StorefrontClient
      store={{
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
      }}
      products={store.products.map((p) => {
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
      })}
      initialCategory={sp.category || "All"}
      nfcTagCode={sp.tag || null}
    />
  );
}
