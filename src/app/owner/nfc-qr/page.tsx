"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QrPreview } from "@/components/shared/QrPreview";

export default function OwnerNfcQrPage() {
  const [tags, setTags] = useState<
    Array<{ id: string; code: string; tagType: string; label: string; scanCount: number }>
  >([]);

  useEffect(() => {
    fetch("/api/owner")
      .then((r) => r.json())
      .then((d) => setTags(d.nfcTags || []));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Store NFC Cards & QR Posters</h1>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tags.map((t) => (
          <div key={t.id} className="bg-white border border-slate-200 rounded-2xl p-5 text-center space-y-3">
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700">
              {t.tagType.replace(/_/g, " ")}
            </span>
            <h3 className="font-bold text-slate-900">{t.label}</h3>
            <QrPreview path={`/t/${t.code}`} alt={t.code} />
            <div className="text-xs font-mono bg-slate-50 py-1.5 rounded-lg">/t/{t.code}</div>
            <div className="text-xs text-slate-500">Total Scans: {t.scanCount}</div>
            <Link
              href={`/t/${t.code}`}
              target="_blank"
              className="inline-block text-xs font-semibold text-emerald-700 hover:underline"
            >
              Simulate Tap / Scan ↗
            </Link>
          </div>
        ))}
      </div>
    </div>
  );
}
