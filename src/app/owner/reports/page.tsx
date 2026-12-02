"use client";

import { useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

export default function OwnerReportsPage() {
  const [metrics, setMetrics] = useState<{
    posSalesInr: number;
    onlineSalesInr: number;
    totalSalesInr: number;
    gstCollectedInr: number;
  } | null>(null);
  const [khatas, setKhatas] = useState<Array<{ id: string; customerName: string; customerPhone: string; balanceDueInr: number }>>([]);

  useEffect(() => {
    fetch("/api/owner")
      .then((r) => r.json())
      .then((d) => {
        setMetrics(d.metrics);
        setKhatas(d.khatas || []);
      });
  }, []);

  if (!metrics) return <div className="text-sm text-slate-500">Loading reports...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">GST & Financial Summary (INR)</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Total Gross Sales</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatInr(metrics.totalSalesInr)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Estimated Output GST (CGST + SGST)</div>
          <div className="text-2xl font-bold text-emerald-700 mt-1">
            {formatInr(metrics.gstCollectedInr)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="text-xs text-slate-500">Channel Split</div>
          <div className="text-sm font-semibold mt-2">
            POS: {formatInr(metrics.posSalesInr)} • NFC/QR: {formatInr(metrics.onlineSalesInr)}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-bold text-slate-900 mb-3">Pending Customer Khata Dues</h2>
        <div className="divide-y divide-slate-100 text-sm">
          {khatas.map((k) => (
            <div key={k.id} className="py-2 flex justify-between">
              <span>
                {k.customerName} ({k.customerPhone})
              </span>
              <span className="font-bold text-amber-700">{formatInr(k.balanceDueInr)}</span>
            </div>
          ))}
          {khatas.length === 0 && (
            <div className="py-4 text-slate-500 text-sm">No Khata dues recorded.</div>
          )}
        </div>
      </div>
    </div>
  );
}
