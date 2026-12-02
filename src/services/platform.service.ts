import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";

export async function getPlatformOverview() {
  const [owners, plans, tags, masterProducts, platformAdmins, orders] = await Promise.all([
    prisma.ownerTenant.findMany({
      include: {
        plan: true,
        stores: true,
        _count: { select: { orders: true, nfcTags: true, memberships: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.plan.findMany({ orderBy: { monthlyInr: "asc" } }),
    prisma.nfcTag.findMany({
      include: {
        owner: { select: { businessName: true } },
        store: { select: { name: true, slug: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    prisma.masterProduct.findMany({ orderBy: { name: "asc" } }),
    prisma.user.findMany({
      where: { platformRole: { in: ["SUPER_ADMIN", "PLATFORM_ADMIN"] } },
      select: { id: true, name: true, phone: true, email: true, platformRole: true, isActive: true },
      orderBy: { createdAt: "asc" },
    }),
    prisma.order.findMany({
      where: { status: { not: "CANCELLED" } },
      select: { totalInr: true, channel: true },
    }),
  ]);

  const totalGmvInr = orders.reduce((s, o) => s + Number(o.totalInr), 0);
  const mrrInr = owners
    .filter((o) => o.status === "ACTIVE")
    .reduce((s, o) => s + Number(o.plan.monthlyInr), 0);

  return {
    metrics: {
      totalOwners: owners.length,
      activeOwners: owners.filter((o) => o.status === "ACTIVE").length,
      totalStores: owners.reduce((s, o) => s + o.stores.length, 0),
      totalNfcTags: tags.length,
      totalScans: tags.reduce((s, t) => s + t.scanCount, 0),
      totalGmvInr,
      mrrInr,
    },
    owners: owners.map((o) => ({
      ...o,
      plan: { ...o.plan, monthlyInr: Number(o.plan.monthlyInr) },
    })),
    plans: plans.map((p) => ({ ...p, monthlyInr: Number(p.monthlyInr) })),
    tags,
    masterProducts: masterProducts.map((m) => ({
      ...m,
      mrpInr: Number(m.mrpInr),
      gstRate: Number(m.gstRate),
    })),
    platformAdmins,
  };
}

export async function createOwnerWithStore(input: {
  businessName: string;
  ownerName: string;
  ownerPhone: string;
  gstin?: string;
  planId: string;
  storeName: string;
  city: string;
  address: string;
  pincode: string;
}) {
  const baseSlug = input.businessName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
  const suffix = Date.now().toString().slice(-4);
  const passwordHash = await bcrypt.hash("password123", 10);

  return prisma.$transaction(async (tx) => {
    const ownerUser = await tx.user.upsert({
      where: { phone: input.ownerPhone.trim() },
      update: { name: input.ownerName.trim() },
      create: {
        name: input.ownerName.trim(),
        phone: input.ownerPhone.trim(),
        passwordHash,
      },
    });

    const ownerTenant = await tx.ownerTenant.create({
      data: {
        businessName: input.businessName.trim(),
        slug: `${baseSlug}-${suffix}`,
        gstin: input.gstin?.trim() || null,
        ownerPhone: input.ownerPhone.trim(),
        planId: input.planId,
        status: "ACTIVE",
        subscriptionEndsAt: new Date(Date.now() + 30 * 86400000),
      },
    });

    const store = await tx.store.create({
      data: {
        ownerId: ownerTenant.id,
        name: input.storeName.trim(),
        slug: `${baseSlug}-store-${suffix}`,
        address: input.address.trim(),
        city: input.city.trim(),
        pincode: input.pincode.trim(),
        phone: input.ownerPhone.trim(),
      },
    });

    await tx.storeMembership.create({
      data: {
        userId: ownerUser.id,
        ownerId: ownerTenant.id,
        storeId: store.id,
        role: "OWNER",
      },
    });

    return { ownerTenant, store };
  });
}
