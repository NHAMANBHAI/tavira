import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> }
) {
  try {
    const { code } = await params;
    const tag = await prisma.nfcTag.findUnique({
      where: { code },
      include: {
        store: { select: { id: true, slug: true, name: true } },
        owner: { select: { status: true } },
      },
    });

    if (!tag || !tag.isActive || !tag.store || tag.owner?.status !== "ACTIVE") {
      return NextResponse.json({ error: "Tag is unassigned or inactive" }, { status: 404 });
    }

    await prisma.nfcTag.update({
      where: { id: tag.id },
      data: { scanCount: { increment: 1 }, lastScannedAt: new Date() },
    });

    return NextResponse.json({
      code: tag.code,
      storeSlug: tag.store.slug,
      storeName: tag.store.name,
      aisleFilter: tag.aisleFilter,
    });
  } catch (err) {
    console.error("Customer tag resolve error:", err);
    return NextResponse.json({ error: "Failed to resolve tag" }, { status: 500 });
  }
}
