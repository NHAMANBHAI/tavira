import { NextResponse, type NextRequest } from "next/server";
import { jwtVerify } from "jose";

const COOKIE_NAME = "tavira_session";

function getSecret() {
  const secret = process.env.JWT_SECRET || "tavira-dev-secret-change-in-production-2026";
  return new TextEncoder().encode(secret);
}

const ROLE_ROUTE_RULES: Array<{
  prefix: string;
  platformRoles?: string[];
  storeRoles?: string[];
}> = [
  { prefix: "/super-admin", platformRoles: ["SUPER_ADMIN"] },
  { prefix: "/api/super-admin", platformRoles: ["SUPER_ADMIN"] },
  { prefix: "/admin", platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"] },
  { prefix: "/api/admin", platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"] },
  { prefix: "/owner", platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"], storeRoles: ["OWNER"] },
  { prefix: "/api/owner", platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"], storeRoles: ["OWNER"] },
  {
    prefix: "/manager",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER"],
  },
  {
    prefix: "/api/manager",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER"],
  },
  {
    prefix: "/cashier",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER", "CASHIER"],
  },
  {
    prefix: "/api/cashier",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER", "CASHIER"],
  },
  {
    prefix: "/picker",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER", "CASHIER", "PICKER"],
  },
  {
    prefix: "/api/picker",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER", "CASHIER", "PICKER"],
  },
  {
    prefix: "/rider",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER", "RIDER"],
  },
  {
    prefix: "/api/rider",
    platformRoles: ["SUPER_ADMIN", "PLATFORM_ADMIN"],
    storeRoles: ["OWNER", "MANAGER", "RIDER"],
  },
];

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const matchedRule = ROLE_ROUTE_RULES.find(
    (r) => pathname === r.prefix || pathname.startsWith(`${r.prefix}/`)
  );

  if (!matchedRule) {
    return NextResponse.next();
  }

  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = new URL("/", request.url);
    loginUrl.searchParams.set("login", "1");
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  try {
    const { payload } = await jwtVerify(token, getSecret());
    const platformRole = String(payload.platformRole || "NONE");
    const storeRoles = Array.isArray(payload.storeRoles)
      ? payload.storeRoles.map(String)
      : [];

    const hasPlatformAccess = matchedRule.platformRoles?.includes(platformRole) ?? false;
    const hasStoreAccess =
      matchedRule.storeRoles?.some((r) => storeRoles.includes(r)) ?? false;

    if (!hasPlatformAccess && !hasStoreAccess) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "Forbidden for your role" }, { status: 403 });
      }
      const deniedUrl = new URL("/", request.url);
      deniedUrl.searchParams.set("forbidden", "1");
      deniedUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(deniedUrl);
    }

    return NextResponse.next();
  } catch {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Invalid session" }, { status: 401 });
    }
    const loginUrl = new URL("/", request.url);
    loginUrl.searchParams.set("login", "1");
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }
}

export const config = {
  matcher: [
    "/super-admin/:path*",
    "/admin/:path*",
    "/owner/:path*",
    "/manager/:path*",
    "/cashier/:path*",
    "/picker/:path*",
    "/rider/:path*",
    "/api/super-admin/:path*",
    "/api/admin/:path*",
    "/api/owner/:path*",
    "/api/manager/:path*",
    "/api/cashier/:path*",
    "/api/picker/:path*",
    "/api/rider/:path*",
  ],
};
