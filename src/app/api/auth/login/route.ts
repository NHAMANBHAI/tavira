import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { setSessionCookie, signSessionToken } from "@/lib/auth";

const loginSchema = z.object({
  phone: z.string().min(6),
  password: z.string().min(1),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Enter valid phone and password" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({
      where: { phone: parsed.data.phone.trim() },
      include: {
        memberships: {
          where: { isActive: true },
          include: { owner: true, store: true },
        },
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const valid = await bcrypt.compare(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Invalid credentials" }, { status: 401 });
    }

    const activeMemberships = user.memberships.filter((m) => m.owner.status === "ACTIVE");
    const storeRoles = Array.from(new Set(activeMemberships.map((m) => m.role)));
    const defaultStoreId = activeMemberships.find((m) => m.storeId)?.storeId ?? null;

    const token = await signSessionToken({
      userId: user.id,
      name: user.name,
      phone: user.phone,
      platformRole: user.platformRole,
      storeRoles,
      defaultStoreId,
    });

    await setSessionCookie(token);

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        platformRole: user.platformRole,
        storeRoles,
        defaultStoreId,
        memberships: activeMemberships.map((m) => ({
          id: m.id,
          role: m.role,
          ownerId: m.ownerId,
          ownerName: m.owner.businessName,
          storeId: m.storeId,
          storeName: m.store?.name ?? "All Branches",
        })),
      },
    });
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Login failed" }, { status: 500 });
  }
}
