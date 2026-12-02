import { PrismaClient, PlatformRole, StoreRole, TagType, OrderChannel, OrderStatus, PaymentMethod, PaymentStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Plans
  const starterPlan = await prisma.plan.upsert({
    where: { slug: "starter" },
    update: {},
    create: {
      name: "Starter Store",
      slug: "starter",
      monthlyInr: 999,
      maxBranches: 1,
      maxStaff: 5,
      hasErp: false,
      hasDelivery: true,
      description: "NFC/QR storefront + in-store POS billing for single shops.",
    },
  });

  const growthPlan = await prisma.plan.upsert({
    where: { slug: "growth-erp" },
    update: {},
    create: {
      name: "Growth ERP + Delivery",
      slug: "growth-erp",
      monthlyInr: 2499,
      maxBranches: 3,
      maxStaff: 25,
      hasErp: true,
      hasDelivery: true,
      description: "Full POS, ERP inventory, supplier POs, picker & rider workflow.",
    },
  });

  await prisma.plan.upsert({
    where: { slug: "enterprise" },
    update: {},
    create: {
      name: "Supermarket Enterprise",
      slug: "enterprise",
      monthlyInr: 5999,
      maxBranches: 20,
      maxStaff: 100,
      hasErp: true,
      hasDelivery: true,
      description: "Multi-branch warehouse transfers, GST reports & priority support.",
    },
  });

  // 2. Users (Platform, Store Owners, Staff, Customer)
  const superAdmin = await prisma.user.upsert({
    where: { phone: "9000000001" },
    update: {},
    create: {
      name: "Arjun Mehta",
      phone: "9000000001",
      email: "superadmin@tavira.in",
      passwordHash,
      platformRole: PlatformRole.SUPER_ADMIN,
    },
  });

  await prisma.user.upsert({
    where: { phone: "9000000002" },
    update: {},
    create: {
      name: "Priya Nair",
      phone: "9000000002",
      email: "admin@tavira.in",
      passwordHash,
      platformRole: PlatformRole.PLATFORM_ADMIN,
    },
  });

  const owner1User = await prisma.user.upsert({
    where: { phone: "9100000001" },
    update: {},
    create: { name: "Rajesh Sharma", phone: "9100000001", email: "rajesh@freshmart.in", passwordHash },
  });
  const manager1User = await prisma.user.upsert({
    where: { phone: "9100000002" },
    update: {},
    create: { name: "Vikram Patel", phone: "9100000002", passwordHash },
  });
  const cashier1User = await prisma.user.upsert({
    where: { phone: "9100000003" },
    update: {},
    create: { name: "Sneha Verma", phone: "9100000003", passwordHash },
  });
  const picker1User = await prisma.user.upsert({
    where: { phone: "9100000004" },
    update: {},
    create: { name: "Aman Gupta", phone: "9100000004", passwordHash },
  });
  const rider1User = await prisma.user.upsert({
    where: { phone: "9100000005" },
    update: {},
    create: { name: "Rohan Yadav", phone: "9100000005", passwordHash },
  });

  const owner2User = await prisma.user.upsert({
    where: { phone: "9200000001" },
    update: {},
    create: { name: "Kavita Reddy", phone: "9200000001", email: "kavita@dailyneeds.in", passwordHash },
  });
  const cashier2User = await prisma.user.upsert({
    where: { phone: "9200000002" },
    update: {},
    create: { name: "Deepak Rao", phone: "9200000002", passwordHash },
  });

  const customerUser = await prisma.user.upsert({
    where: { phone: "9800000001" },
    update: {},
    create: { name: "Ananya Iyer", phone: "9800000001", email: "ananya@gmail.com", passwordHash },
  });

  // 3. Owner Tenants & Stores
  const owner1 = await prisma.ownerTenant.upsert({
    where: { slug: "freshmart-retail" },
    update: {},
    create: {
      businessName: "FreshMart Retail Pvt Ltd",
      slug: "freshmart-retail",
      gstin: "29AABCF1234D1Z5",
      ownerPhone: "9100000001",
      planId: growthPlan.id,
      subscriptionEndsAt: new Date(Date.now() + 30 * 86400000),
    },
  });

  const owner2 = await prisma.ownerTenant.upsert({
    where: { slug: "dailyneeds-mart" },
    update: {},
    create: {
      businessName: "DailyNeeds Kirana & Mart",
      slug: "dailyneeds-mart",
      gstin: "29AABCD5678E1Z2",
      ownerPhone: "9200000001",
      planId: starterPlan.id,
      subscriptionEndsAt: new Date(Date.now() + 30 * 86400000),
    },
  });

  const store1 = await prisma.store.upsert({
    where: { slug: "freshmart-indiranagar" },
    update: {},
    create: {
      ownerId: owner1.id,
      name: "FreshMart Indiranagar",
      slug: "freshmart-indiranagar",
      address: "100 Feet Road, HAL 2nd Stage, Indiranagar",
      city: "Bengaluru",
      pincode: "560038",
      phone: "9100000001",
      upiId: "freshmart.ind@upi",
      deliveryFeeInr: 20,
      freeDeliveryAboveInr: 499,
    },
  });

  const store2 = await prisma.store.upsert({
    where: { slug: "dailyneeds-koramangala" },
    update: {},
    create: {
      ownerId: owner2.id,
      name: "DailyNeeds Koramangala",
      slug: "dailyneeds-koramangala",
      address: "4th Block, Near Sony Signal, Koramangala",
      city: "Bengaluru",
      pincode: "560034",
      phone: "9200000001",
      upiId: "dailyneeds@upi",
      deliveryFeeInr: 15,
      freeDeliveryAboveInr: 299,
    },
  });

  // 4. Memberships
  const memberships: Array<{ userId: string; ownerId: string; storeId: string; role: StoreRole }> = [
    { userId: owner1User.id, ownerId: owner1.id, storeId: store1.id, role: StoreRole.OWNER },
    { userId: manager1User.id, ownerId: owner1.id, storeId: store1.id, role: StoreRole.MANAGER },
    { userId: cashier1User.id, ownerId: owner1.id, storeId: store1.id, role: StoreRole.CASHIER },
    { userId: picker1User.id, ownerId: owner1.id, storeId: store1.id, role: StoreRole.PICKER },
    { userId: rider1User.id, ownerId: owner1.id, storeId: store1.id, role: StoreRole.RIDER },
    { userId: owner2User.id, ownerId: owner2.id, storeId: store2.id, role: StoreRole.OWNER },
    { userId: cashier2User.id, ownerId: owner2.id, storeId: store2.id, role: StoreRole.CASHIER },
  ];

  for (const m of memberships) {
    await prisma.storeMembership.upsert({
      where: {
        userId_ownerId_storeId_role: {
          userId: m.userId,
          ownerId: m.ownerId,
          storeId: m.storeId,
          role: m.role,
        },
      },
      update: {},
      create: m,
    });
  }

  // 5. Master Products & Store Products
  const masterItems = [
    { barcode: "8901262010016", name: "Amul Taaza Toned Milk", brand: "Amul", category: "Dairy & Eggs", unit: "1 L", gstRate: 0, mrpInr: 54, selling: 54, cost: 48, aisle: "Dairy-A1", stock: 45 },
    { barcode: "8901725121105", name: "Aashirvaad Shudh Chakki Atta", brand: "Aashirvaad", category: "Staples & Grains", unit: "5 kg", gstRate: 5, mrpInr: 265, selling: 245, cost: 215, aisle: "Grains-B2", stock: 22 },
    { barcode: "8901499008114", name: "Fortune Sunlite Refined Oil", brand: "Fortune", category: "Cooking Oil", unit: "1 L", gstRate: 5, mrpInr: 160, selling: 148, cost: 132, aisle: "Oil-B4", stock: 30 },
    { barcode: "8901808001012", name: "India Gate Classic Basmati Rice", brand: "India Gate", category: "Staples & Grains", unit: "1 kg", gstRate: 5, mrpInr: 155, selling: 135, cost: 112, aisle: "Grains-B1", stock: 38 },
    { barcode: "8904043901015", name: "Tata Salt Iodized", brand: "Tata", category: "Staples & Grains", unit: "1 kg", gstRate: 0, mrpInr: 28, selling: 28, cost: 23, aisle: "Spices-C1", stock: 60 },
    { barcode: "8901058851298", name: "Maggi 2-Minute Masala Noodles", brand: "Nestle", category: "Snacks & Noodles", unit: "280 g", gstRate: 12, mrpInr: 60, selling: 56, cost: 47, aisle: "Snacks-D1", stock: 40 },
    { barcode: "8901030792106", name: "Surf Excel Quick Wash Detergent", brand: "Surf Excel", category: "Home Care", unit: "1 kg", gstRate: 18, mrpInr: 150, selling: 135, cost: 114, aisle: "Home-E2", stock: 18 },
    { barcode: "8901063019102", name: "Britannia Good Day Cashew Cookies", brand: "Britannia", category: "Snacks & Noodles", unit: "200 g", gstRate: 12, mrpInr: 40, selling: 35, cost: 28, aisle: "Snacks-D3", stock: 8 },
    { barcode: "2000000000101", name: "Fresh Farm Tomatoes (Loose)", brand: "Local Farm", category: "Fruits & Veg", unit: "1 kg", gstRate: 0, mrpInr: 45, selling: 40, cost: 28, aisle: "Produce-F1", stock: 25 },
    { barcode: "8901030561108", name: "Brooke Bond Red Label Tea", brand: "Red Label", category: "Beverages", unit: "500 g", gstRate: 5, mrpInr: 285, selling: 260, cost: 225, aisle: "Bev-C3", stock: 15 },
  ];

  const createdStore1Products: Array<{ id: string; name: string; unit: string; sellingPriceInr: number; gstRate: number }> = [];

  for (const item of masterItems) {
    const master = await prisma.masterProduct.upsert({
      where: { barcode: item.barcode },
      update: {},
      create: {
        barcode: item.barcode,
        name: item.name,
        brand: item.brand,
        category: item.category,
        unit: item.unit,
        gstRate: item.gstRate,
        mrpInr: item.mrpInr,
      },
    });

    const sp1 = await prisma.storeProduct.upsert({
      where: { storeId_barcode: { storeId: store1.id, barcode: item.barcode } },
      update: {},
      create: {
        storeId: store1.id,
        masterProductId: master.id,
        barcode: item.barcode,
        name: item.name,
        category: item.category,
        unit: item.unit,
        aisle: item.aisle,
        mrpInr: item.mrpInr,
        sellingPriceInr: item.selling,
        costPriceInr: item.cost,
        gstRate: item.gstRate,
        stockQty: item.stock,
        reorderLevel: 10,
        batchNumber: "B2026-11",
        expiryDate: new Date(Date.now() + 45 * 86400000),
      },
    });
    createdStore1Products.push({
      id: sp1.id,
      name: sp1.name,
      unit: sp1.unit,
      sellingPriceInr: Number(sp1.sellingPriceInr),
      gstRate: Number(sp1.gstRate),
    });

    // Seed top 6 items for Store 2 as well
    if (createdStore1Products.length <= 6) {
      await prisma.storeProduct.upsert({
        where: { storeId_barcode: { storeId: store2.id, barcode: item.barcode } },
        update: {},
        create: {
          storeId: store2.id,
          masterProductId: master.id,
          barcode: item.barcode,
          name: item.name,
          category: item.category,
          unit: item.unit,
          aisle: item.aisle,
          mrpInr: item.mrpInr,
          sellingPriceInr: item.selling + 2,
          costPriceInr: item.cost,
          gstRate: item.gstRate,
          stockQty: 20,
          reorderLevel: 8,
        },
      });
    }
  }

  // 6. NFC & QR Tags
  const tags = [
    { code: "FRSH-MAG-01", tagType: TagType.FRIDGE_MAGNET, label: "FreshMart Home Fridge Magnet", ownerId: owner1.id, storeId: store1.id, aisleFilter: null },
    { code: "FRSH-DAIRY-02", tagType: TagType.SHELF, label: "FreshMart Dairy Aisle Tag", ownerId: owner1.id, storeId: store1.id, aisleFilter: "Dairy & Eggs" },
    { code: "DLY-CTR-01", tagType: TagType.COUNTER, label: "DailyNeeds Counter Standee", ownerId: owner2.id, storeId: store2.id, aisleFilter: null },
    { code: "TAG-BLANK-101", tagType: TagType.FRIDGE_MAGNET, label: "Unassigned Batch #101", ownerId: null, storeId: null, aisleFilter: null },
    { code: "TAG-BLANK-102", tagType: TagType.SHELF, label: "Unassigned Batch #102", ownerId: null, storeId: null, aisleFilter: null },
  ];

  for (const t of tags) {
    await prisma.nfcTag.upsert({
      where: { code: t.code },
      update: {},
      create: t,
    });
  }

  // 7. Supplier & Sample Orders (only create if none exist)
  const existingOrders = await prisma.order.count();
  if (existingOrders === 0 && createdStore1Products.length >= 3) {
    const sup = await prisma.supplier.create({
      data: {
        ownerId: owner1.id,
        name: "Metro Cash & Carry Wholesale",
        phone: "9845011223",
        gstin: "29AABCM9988K1Z1",
        address: "Yeshwanthpur Industrial Area, Bengaluru",
      },
    });

    await prisma.purchaseOrder.create({
      data: {
        ownerId: owner1.id,
        storeId: store1.id,
        supplierId: sup.id,
        poNumber: "PO-2026-1001",
        status: "ORDERED",
        totalCostInr: 4300,
        notes: "Weekly Atta & Oil restock",
        items: {
          create: [
            {
              storeProductId: createdStore1Products[1].id,
              productName: createdStore1Products[1].name,
              qty: 20,
              unitCostInr: 215,
              batchNumber: "B2026-12",
            },
          ],
        },
      },
    });

    const p0 = createdStore1Products[0];
    const p1 = createdStore1Products[1];
    const p2 = createdStore1Products[2];

    // Order 1: PLACED via NFC_QR
    await prisma.order.create({
      data: {
        orderNumber: "ORD-1001",
        ownerId: owner1.id,
        storeId: store1.id,
        channel: OrderChannel.NFC_QR,
        status: OrderStatus.PLACED,
        paymentMethod: PaymentMethod.UPI,
        paymentStatus: PaymentStatus.PAID,
        customerId: customerUser.id,
        customerName: "Ananya Iyer",
        customerPhone: "9800000001",
        deliveryAddress: "Flat 302, Palm Grove Apt, 12th Main Indiranagar",
        nfcTagCode: "FRSH-MAG-01",
        subtotalInr: 353,
        gstTotalInr: 12.25,
        deliveryFeeInr: 20,
        totalInr: 373,
        deliveryOtp: "4821",
        items: {
          create: [
            { storeProductId: p0.id, productName: p0.name, unit: p0.unit, qty: 2, unitPriceInr: p0.sellingPriceInr, gstRate: p0.gstRate, gstAmountInr: 0, lineTotalInr: 108 },
            { storeProductId: p1.id, productName: p1.name, unit: p1.unit, qty: 1, unitPriceInr: p1.sellingPriceInr, gstRate: p1.gstRate, gstAmountInr: 12.25, lineTotalInr: 245 },
          ],
        },
      },
    });

    // Order 2: PACKED waiting for Delivery Rider
    await prisma.order.create({
      data: {
        orderNumber: "ORD-1002",
        ownerId: owner1.id,
        storeId: store1.id,
        channel: OrderChannel.NFC_QR,
        status: OrderStatus.PACKED,
        paymentMethod: PaymentMethod.CASH,
        paymentStatus: PaymentStatus.PENDING,
        customerName: "Karthik Nair",
        customerPhone: "9811122233",
        deliveryAddress: "No 18, 6th Cross, Defence Colony, Indiranagar",
        nfcTagCode: "FRSH-MAG-01",
        subtotalInr: 148,
        gstTotalInr: 7.4,
        deliveryFeeInr: 20,
        totalInr: 168,
        deliveryOtp: "7390",
        bagCount: 1,
        pickerUserId: picker1User.id,
        riderUserId: rider1User.id,
        items: {
          create: [
            { storeProductId: p2.id, productName: p2.name, unit: p2.unit, qty: 1, unitPriceInr: p2.sellingPriceInr, gstRate: p2.gstRate, gstAmountInr: 7.4, lineTotalInr: 148, pickedQty: 1 },
          ],
        },
      },
    });

    // Order 3: Completed POS sale
    await prisma.order.create({
      data: {
        orderNumber: "POS-2001",
        ownerId: owner1.id,
        storeId: store1.id,
        channel: OrderChannel.POS,
        status: OrderStatus.COMPLETED,
        paymentMethod: PaymentMethod.CASH,
        paymentStatus: PaymentStatus.PAID,
        customerName: "Walk-in Customer",
        customerPhone: "9999999999",
        subtotalInr: 108,
        gstTotalInr: 0,
        deliveryFeeInr: 0,
        totalInr: 108,
        cashierUserId: cashier1User.id,
        items: {
          create: [
            { storeProductId: p0.id, productName: p0.name, unit: p0.unit, qty: 2, unitPriceInr: p0.sellingPriceInr, gstRate: p0.gstRate, gstAmountInr: 0, lineTotalInr: 108, pickedQty: 2 },
          ],
        },
      },
    });
  }

  console.log("Seed completed successfully. Super Admin phone:", superAdmin.phone);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
