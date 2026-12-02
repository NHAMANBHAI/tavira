import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { Tag, ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function NfcTagResolverPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;

  const tag = await prisma.nfcTag.findUnique({
    where: { code },
    include: {
      store: { select: { slug: true } },
      owner: { select: { status: true } },
    },
  });

  if (tag && tag.isActive && tag.store && tag.owner?.status === "ACTIVE") {
    await prisma.nfcTag.update({
      where: { id: tag.id },
      data: { scanCount: { increment: 1 }, lastScannedAt: new Date() },
    });

    const query = new URLSearchParams({ tag: tag.code });
    if (tag.aisleFilter) {
      query.set("category", tag.aisleFilter);
    }
    redirect(`/customer/store/${tag.store.slug}?${query.toString()}`);
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
      <div className="max-w-md w-full bg-white border border-slate-200 rounded-2xl p-6 text-center shadow-sm">
        <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-4">
          <Tag className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-semibold text-slate-900 mb-2">
          NFC / QR Tag Not Assigned Yet
        </h1>
        <p className="text-sm text-slate-600 mb-5">
          Tag code <span className="font-mono font-semibold text-slate-900">{code}</span> is blank
          stock or inactive. Assign it from the Admin or Super Admin portal to route shoppers to a
          store.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 text-white text-sm font-medium hover:bg-emerald-700"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
      </div>
    </div>
  );
}
