import { prisma } from "@/lib/prisma";
import { generateDeliveryOtp, generateOrderNumber } from "@/lib/format";

export async function createCustomerNfcOrder(input: {
  storeSlug: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  paymentMethod: "UPI" | "CASH";
  nfcTagCode?: string | null;
  notes?: string;
  items: Array<{ storeProductId: string; qty: number }>;
}) {
  const store = await prisma.store.findUnique({
    where: { slug: input.storeSlug },
    include: { owner: true },
  });

  if (!store || store.owner.status !== "ACTIVE" || !store.isOpen) {
    throw new Error("Store is currently unavailable");
  }

  return prisma.$transaction(async (tx) => {
    let subtotal = 0;
    let gstTotal = 0;
    const lineItems: Array<{
      storeProductId: string;
      productName: string;
      unit: string;
      qty: number;
      unitPriceInr: number;
      gstRate: number;
      gstAmountInr: number;
      lineTotalInr: number;
    }> = [];

    for (const reqItem of input.items) {
      const product = await tx.storeProduct.findFirst({
        where: { id: reqItem.storeProductId, storeId: store.id, isActive: true },
      });
      if (!product) throw new Error("One of the selected items is unavailable");

      const available = Number(product.stockQty) - Number(product.reservedQty);
      if (available < reqItem.qty) {
        throw new Error(`Insufficient stock for ${product.name} (${available} left)`);
      }

      const price = Number(product.sellingPriceInr);
      const gstRate = Number(product.gstRate);
      const lineTotal = Number((price * reqItem.qty).toFixed(2));
      const gstAmount = Number(((lineTotal * gstRate) / (100 + gstRate)).toFixed(2));

      subtotal += lineTotal;
      gstTotal += gstAmount;

      lineItems.push({
        storeProductId: product.id,
        productName: product.name,
        unit: product.unit,
        qty: reqItem.qty,
        unitPriceInr: price,
        gstRate,
        gstAmountInr: gstAmount,
        lineTotalInr: lineTotal,
      });

      await tx.storeProduct.update({
        where: { id: product.id },
        data: { reservedQty: { increment: reqItem.qty } },
      });
    }

    const freeThreshold = Number(store.freeDeliveryAboveInr);
    const deliveryFee = subtotal >= freeThreshold ? 0 : Number(store.deliveryFeeInr);
    const total = Number((subtotal + deliveryFee).toFixed(2));

    const matchedCustomer = await tx.user.findUnique({
      where: { phone: input.customerPhone.trim() },
      select: { id: true },
    });

    const order = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber("ORD"),
        ownerId: store.ownerId,
        storeId: store.id,
        channel: "NFC_QR",
        status: "PLACED",
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === "UPI" ? "PAID" : "PENDING",
        customerId: matchedCustomer?.id ?? null,
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        deliveryAddress: input.deliveryAddress.trim(),
        nfcTagCode: input.nfcTagCode || null,
        subtotalInr: subtotal,
        gstTotalInr: Number(gstTotal.toFixed(2)),
        deliveryFeeInr: deliveryFee,
        totalInr: total,
        deliveryOtp: generateDeliveryOtp(),
        notes: input.notes || null,
        items: { create: lineItems },
      },
      include: { items: true },
    });

    for (const li of lineItems) {
      await tx.stockMovement.create({
        data: {
          storeId: store.id,
          storeProductId: li.storeProductId,
          type: "ONLINE_RESERVE",
          qtyDelta: -li.qty,
          referenceId: order.orderNumber,
          note: `Reserved for ${order.orderNumber}`,
        },
      });
    }

    return order;
  });
}

export async function createPosBill(
  storeId: string,
  userId: string,
  userName: string,
  input: {
    customerName?: string;
    customerPhone?: string;
    paymentMethod: "CASH" | "UPI" | "CARD" | "KHATA";
    discountInr: number;
    items: Array<{ storeProductId: string; qty: number }>;
  }
) {
  const store = await prisma.store.findUnique({ where: { id: storeId } });
  if (!store) throw new Error("Store not found");

  if (
    input.paymentMethod === "KHATA" &&
    (!input.customerPhone || input.customerPhone.trim().length < 8)
  ) {
    throw new Error("Customer phone is required for Khata / Credit billing");
  }

  return prisma.$transaction(async (tx) => {
    let subtotal = 0;
    let gstTotal = 0;
    const lineItems: Array<{
      storeProductId: string;
      productName: string;
      unit: string;
      qty: number;
      unitPriceInr: number;
      gstRate: number;
      gstAmountInr: number;
      lineTotalInr: number;
      pickedQty: number;
    }> = [];

    for (const reqItem of input.items) {
      const product = await tx.storeProduct.findFirst({
        where: { id: reqItem.storeProductId, storeId },
      });
      if (!product) throw new Error("Product not found in store");

      const available = Number(product.stockQty) - Number(product.reservedQty);
      if (available < reqItem.qty) {
        throw new Error(`Insufficient stock for ${product.name} (${available} available)`);
      }

      const price = Number(product.sellingPriceInr);
      const gstRate = Number(product.gstRate);
      const lineTotal = Number((price * reqItem.qty).toFixed(2));
      const gstAmount = Number(((lineTotal * gstRate) / (100 + gstRate)).toFixed(2));

      subtotal += lineTotal;
      gstTotal += gstAmount;

      lineItems.push({
        storeProductId: product.id,
        productName: product.name,
        unit: product.unit,
        qty: reqItem.qty,
        unitPriceInr: price,
        gstRate,
        gstAmountInr: gstAmount,
        lineTotalInr: lineTotal,
        pickedQty: reqItem.qty,
      });

      await tx.storeProduct.update({
        where: { id: product.id },
        data: { stockQty: { decrement: reqItem.qty } },
      });
    }

    const discount = Math.min(subtotal, input.discountInr);
    const total = Number((subtotal - discount).toFixed(2));

    const created = await tx.order.create({
      data: {
        orderNumber: generateOrderNumber("POS"),
        ownerId: store.ownerId,
        storeId: store.id,
        channel: "POS",
        status: "COMPLETED",
        paymentMethod: input.paymentMethod,
        paymentStatus: input.paymentMethod === "KHATA" ? "PENDING" : "PAID",
        customerName: input.customerName?.trim() || "Walk-in Customer",
        customerPhone: input.customerPhone?.trim() || "9999999999",
        subtotalInr: subtotal,
        gstTotalInr: Number(gstTotal.toFixed(2)),
        discountInr: discount,
        deliveryFeeInr: 0,
        totalInr: total,
        cashierUserId: userId,
        deliveredAt: new Date(),
        items: { create: lineItems },
      },
      include: { items: true },
    });

    for (const li of lineItems) {
      await tx.stockMovement.create({
        data: {
          storeId: store.id,
          storeProductId: li.storeProductId,
          type: "POS_SALE",
          qtyDelta: -li.qty,
          referenceId: created.orderNumber,
          note: `POS counter sale by ${userName}`,
          createdByUserId: userId,
        },
      });
    }

    if (input.paymentMethod === "KHATA" && input.customerPhone) {
      await tx.customerKhata.upsert({
        where: {
          storeId_customerPhone: {
            storeId: store.id,
            customerPhone: input.customerPhone.trim(),
          },
        },
        update: { balanceDueInr: { increment: total } },
        create: {
          ownerId: store.ownerId,
          storeId: store.id,
          customerPhone: input.customerPhone.trim(),
          customerName: input.customerName?.trim() || "Customer",
          balanceDueInr: total,
        },
      });
    }

    return created;
  });
}

export async function updateStoreOrderStatus(
  storeId: string,
  userId: string,
  userName: string,
  input: {
    orderId: string;
    action:
      | "ACCEPT"
      | "START_PICKING"
      | "MARK_PACKED"
      | "ASSIGN_RIDER"
      | "MARK_DELIVERED"
      | "CANCEL"
      | "TOGGLE_ITEM_UNAVAILABLE";
    riderUserId?: string;
    bagCount?: number;
    deliveryOtp?: string;
    orderItemId?: string;
    substituteNote?: string;
  }
) {
  const existing = await prisma.order.findFirst({
    where: { id: input.orderId, storeId },
    include: { items: true },
  });
  if (!existing) throw new Error("Order not found");

  if (input.action === "TOGGLE_ITEM_UNAVAILABLE" && input.orderItemId) {
    const targetItem = existing.items.find((i) => i.id === input.orderItemId);
    if (!targetItem) throw new Error("Order item not found");

    await prisma.orderItem.update({
      where: { id: targetItem.id },
      data: {
        isUnavailable: !targetItem.isUnavailable,
        substituteNote: input.substituteNote ?? targetItem.substituteNote,
      },
    });
    return;
  }

  if (input.action === "ACCEPT") {
    await prisma.order.update({ where: { id: existing.id }, data: { status: "ACCEPTED" } });
  } else if (input.action === "START_PICKING") {
    await prisma.order.update({
      where: { id: existing.id },
      data: { status: "PICKING", pickerUserId: userId },
    });
  } else if (input.action === "MARK_PACKED") {
    await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        if (!item.isUnavailable) {
          await tx.orderItem.update({ where: { id: item.id }, data: { pickedQty: item.qty } });
        }
      }
      await tx.order.update({
        where: { id: existing.id },
        data: {
          status: "PACKED",
          pickerUserId: existing.pickerUserId ?? userId,
          bagCount: input.bagCount ?? existing.bagCount,
          ...(input.riderUserId ? { riderUserId: input.riderUserId } : {}),
        },
      });
    });
  } else if (input.action === "ASSIGN_RIDER") {
    await prisma.order.update({
      where: { id: existing.id },
      data: {
        riderUserId: input.riderUserId ?? userId,
        status: "OUT_FOR_DELIVERY",
      },
    });
  } else if (input.action === "MARK_DELIVERED") {
    if (existing.deliveryOtp && input.deliveryOtp?.trim() !== existing.deliveryOtp) {
      throw new Error("Invalid Delivery OTP. Ask customer for 4-digit OTP.");
    }

    await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        if (!item.isUnavailable) {
          await tx.storeProduct.update({
            where: { id: item.storeProductId },
            data: {
              reservedQty: { decrement: item.qty },
              stockQty: { decrement: item.qty },
            },
          });
          await tx.stockMovement.create({
            data: {
              storeId,
              storeProductId: item.storeProductId,
              type: "ONLINE_SALE",
              qtyDelta: -Number(item.qty),
              referenceId: existing.orderNumber,
              note: `Delivered by ${userName}`,
              createdByUserId: userId,
            },
          });
        } else {
          await tx.storeProduct.update({
            where: { id: item.storeProductId },
            data: { reservedQty: { decrement: item.qty } },
          });
        }
      }

      await tx.order.update({
        where: { id: existing.id },
        data: {
          status: "DELIVERED",
          deliveredAt: new Date(),
          paymentStatus:
            existing.paymentMethod === "CASH" ? "COD_COLLECTED" : existing.paymentStatus,
        },
      });
    });
  } else if (input.action === "CANCEL") {
    if (["DELIVERED", "COMPLETED", "CANCELLED"].includes(existing.status)) {
      throw new Error("Cannot cancel this order");
    }
    await prisma.$transaction(async (tx) => {
      for (const item of existing.items) {
        await tx.storeProduct.update({
          where: { id: item.storeProductId },
          data: { reservedQty: { decrement: item.qty } },
        });
        await tx.stockMovement.create({
          data: {
            storeId,
            storeProductId: item.storeProductId,
            type: "ONLINE_RELEASE",
            qtyDelta: Number(item.qty),
            referenceId: existing.orderNumber,
            note: `Cancelled by ${userName}`,
            createdByUserId: userId,
          },
        });
      }
      await tx.order.update({ where: { id: existing.id }, data: { status: "CANCELLED" } });
    });
  }
}
