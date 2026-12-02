import { prisma } from "@/lib/prisma";

export async function getStoreOverview(storeId: string) {
  const store = await prisma.store.findUnique({
    where: { id: storeId },
    include: {
      owner: {
        include: { plan: true },
      },
    },
  });
  if (!store) return null;

  const [orders, products, staff, nfcTags, khatas, settlements] = await Promise.all([
    prisma.order.findMany({
      where: { storeId },
      include: {
        items: true,
        rider: { select: { id: true, name: true, phone: true } },
        picker: { select: { id: true, name: true } },
        cashier: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    prisma.storeProduct.findMany({
      where: { storeId },
      orderBy: { name: "asc" },
    }),
    prisma.storeMembership.findMany({
      where: { ownerId: store.ownerId, isActive: true, OR: [{ storeId }, { storeId: null }] },
      include: { user: { select: { id: true, name: true, phone: true } } },
    }),
    prisma.nfcTag.findMany({
      where: { storeId },
      orderBy: { createdAt: "desc" },
    }),
    prisma.customerKhata.findMany({
      where: { storeId },
      orderBy: { balanceDueInr: "desc" },
    }),
    prisma.riderSettlement.findMany({
      where: { storeId },
      include: { rider: { select: { name: true } }, settledBy: { select: { name: true } } },
      orderBy: { settledAt: "desc" },
      take: 20,
    }),
  ]);

  const posSalesInr = orders
    .filter((o) => o.channel === "POS" && o.status !== "CANCELLED")
    .reduce((sum, o) => sum + Number(o.totalInr), 0);

  const onlineSalesInr = orders
    .filter((o) => o.channel !== "POS" && o.status !== "CANCELLED")
    .reduce((sum, o) => sum + Number(o.totalInr), 0);

  const gstCollectedInr = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + Number(o.gstTotalInr), 0);

  const pendingOrdersCount = orders.filter((o) =>
    ["PLACED", "ACCEPTED", "PICKING", "PACKED", "OUT_FOR_DELIVERY"].includes(o.status)
  ).length;

  const lowStockCount = products.filter(
    (p) => Number(p.stockQty) - Number(p.reservedQty) <= Number(p.reorderLevel)
  ).length;

  const now = Date.now();
  const expiringSoonCount = products.filter(
    (p) => p.expiryDate && p.expiryDate.getTime() - now <= 15 * 86400000
  ).length;

  return {
    store: {
      ...store,
      deliveryFeeInr: Number(store.deliveryFeeInr),
      freeDeliveryAboveInr: Number(store.freeDeliveryAboveInr),
      owner: {
        ...store.owner,
        plan: {
          ...store.owner.plan,
          monthlyInr: Number(store.owner.plan.monthlyInr),
        },
      },
    },
    metrics: {
      posSalesInr,
      onlineSalesInr,
      totalSalesInr: posSalesInr + onlineSalesInr,
      gstCollectedInr,
      pendingOrdersCount,
      lowStockCount,
      expiringSoonCount,
      productCount: products.length,
    },
    orders: orders.map((o) => ({
      ...o,
      subtotalInr: Number(o.subtotalInr),
      gstTotalInr: Number(o.gstTotalInr),
      discountInr: Number(o.discountInr),
      deliveryFeeInr: Number(o.deliveryFeeInr),
      totalInr: Number(o.totalInr),
      items: o.items.map((it) => ({
        ...it,
        qty: Number(it.qty),
        unitPriceInr: Number(it.unitPriceInr),
        gstRate: Number(it.gstRate),
        gstAmountInr: Number(it.gstAmountInr),
        lineTotalInr: Number(it.lineTotalInr),
        pickedQty: Number(it.pickedQty),
      })),
    })),
    products: products.map((p) => ({
      ...p,
      mrpInr: Number(p.mrpInr),
      sellingPriceInr: Number(p.sellingPriceInr),
      costPriceInr: Number(p.costPriceInr),
      gstRate: Number(p.gstRate),
      stockQty: Number(p.stockQty),
      reservedQty: Number(p.reservedQty),
      availableQty: Math.max(0, Number(p.stockQty) - Number(p.reservedQty)),
      reorderLevel: Number(p.reorderLevel),
    })),
    staff: staff.map((s) => ({
      membershipId: s.id,
      userId: s.user.id,
      name: s.user.name,
      phone: s.user.phone,
      role: s.role,
    })),
    nfcTags,
    khatas: khatas.map((k) => ({ ...k, balanceDueInr: Number(k.balanceDueInr) })),
    settlements: settlements.map((s) => ({
      ...s,
      collectedCodInr: Number(s.collectedCodInr),
    })),
  };
}

export async function getErpData(storeId: string) {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) return null;

  const [suppliers, purchaseOrders, movements] = await Promise.all([
    prisma.supplier.findMany({ where: { ownerId: store.ownerId }, orderBy: { name: "asc" } }),
    prisma.purchaseOrder.findMany({
      where: { storeId },
      include: { supplier: true, items: true },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
    prisma.stockMovement.findMany({
      where: { storeId },
      include: {
        storeProduct: { select: { name: true, unit: true } },
        createdBy: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 30,
    }),
  ]);

  return {
    suppliers,
    purchaseOrders: purchaseOrders.map((po) => ({
      ...po,
      totalCostInr: Number(po.totalCostInr),
      items: po.items.map((it) => ({
        ...it,
        qty: Number(it.qty),
        unitCostInr: Number(it.unitCostInr),
      })),
    })),
    movements: movements.map((m) => ({
      ...m,
      qtyDelta: Number(m.qtyDelta),
    })),
  };
}

export async function receivePurchaseOrderGrn(
  storeId: string,
  userId: string,
  userName: string,
  purchaseOrderId: string
) {
  const po = await prisma.purchaseOrder.findFirst({
    where: { id: purchaseOrderId, storeId },
    include: { items: true },
  });
  if (!po || po.status === "RECEIVED") {
    throw new Error("Purchase order not found or already received");
  }

  await prisma.$transaction(async (tx) => {
    for (const item of po.items) {
      await tx.storeProduct.update({
        where: { id: item.storeProductId },
        data: {
          stockQty: { increment: item.qty },
          costPriceInr: item.unitCostInr,
          ...(item.batchNumber ? { batchNumber: item.batchNumber } : {}),
          ...(item.expiryDate ? { expiryDate: item.expiryDate } : {}),
        },
      });
      await tx.stockMovement.create({
        data: {
          storeId,
          storeProductId: item.storeProductId,
          type: "GRN_IN",
          qtyDelta: Number(item.qty),
          referenceId: po.poNumber,
          note: `GRN received by ${userName}`,
          createdByUserId: userId,
        },
      });
    }
    await tx.purchaseOrder.update({
      where: { id: po.id },
      data: { status: "RECEIVED", receivedAt: new Date() },
    });
  });
}

export async function settleRiderCod(
  storeId: string,
  settledByUserId: string,
  riderUserId: string,
  amountInr: number,
  note?: string
) {
  await prisma.$transaction(async (tx) => {
    await tx.riderSettlement.create({
      data: {
        storeId,
        riderUserId,
        collectedCodInr: amountInr,
        settledByUserId,
        note: note || "COD shift settlement",
      },
    });
    await tx.order.updateMany({
      where: {
        storeId,
        riderUserId,
        paymentStatus: "COD_COLLECTED",
      },
      data: { paymentStatus: "SETTLED" },
    });
  });
}
