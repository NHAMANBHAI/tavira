import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "./prisma";
import type { PlatformRole, StoreRole } from "@prisma/client";

export const COOKIE_NAME = "tavira_session";

function getSecret() {
  const secret = process.env.JWT_SECRET || "tavira-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  name: string;
  phone: string;
  platformRole: PlatformRole;
  storeRoles: StoreRole[];
  defaultStoreId: string | null;
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("7d")
    .sign(getSecret());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret());
    return {
      userId: String(payload.userId),
      name: String(payload.name),
      phone: String(payload.phone),
      platformRole: (payload.platformRole as PlatformRole) || "NONE",
      storeRoles: Array.isArray(payload.storeRoles) ? (payload.storeRoles as StoreRole[]) : [],
      defaultStoreId: payload.defaultStoreId ? String(payload.defaultStoreId) : null,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(token: string) {
  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(COOKIE_NAME);
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const parsed = await verifySessionToken(token);
  if (!parsed) return null;

  const user = await prisma.user.findUnique({
    where: { id: parsed.userId },
    select: {
      id: true,
      name: true,
      phone: true,
      email: true,
      platformRole: true,
      isActive: true,
      memberships: {
        where: { isActive: true },
        include: {
          owner: {
            select: {
              id: true,
              businessName: true,
              slug: true,
              status: true,
              plan: { select: { name: true, hasErp: true, hasDelivery: true } },
            },
          },
          store: {
            select: {
              id: true,
              name: true,
              slug: true,
              city: true,
              upiId: true,
              deliveryFeeInr: true,
              freeDeliveryAboveInr: true,
            },
          },
        },
      },
    },
  });

  if (!user || !user.isActive) return null;
  return user;
}

export function resolveActiveStoreId(
  user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>,
  requestedStoreId?: string | null
): string | null {
  if (requestedStoreId) {
    if (user.platformRole === "SUPER_ADMIN" || user.platformRole === "PLATFORM_ADMIN") {
      return requestedStoreId;
    }
    const found = user.memberships.find(
      (m) => m.isActive && m.owner.status === "ACTIVE" && m.storeId === requestedStoreId
    );
    if (found) return found.storeId;
  }
  const active = user.memberships.find((m) => m.isActive && m.owner.status === "ACTIVE" && m.storeId);
  return active?.storeId ?? null;
}

export function hasStoreRole(
  user: NonNullable<Awaited<ReturnType<typeof getSessionUser>>>,
  storeId: string,
  allowedRoles: StoreRole[]
): boolean {
  if (user.platformRole === "SUPER_ADMIN" || user.platformRole === "PLATFORM_ADMIN") {
    return true;
  }
  return user.memberships.some(
    (m) =>
      m.isActive &&
      m.owner.status === "ACTIVE" &&
      (m.storeId === storeId || m.storeId === null) &&
      allowedRoles.includes(m.role)
  );
}
