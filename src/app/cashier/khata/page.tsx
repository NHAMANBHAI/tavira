"use client";

import { useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface KhataEntry {
  id: string;
  customerName: string;
  customerPhone: string;
  balanceDueInr: number;
}

export default function CashierKhataPage() {
  const [khatas, setKhatas] = useState<KhataEntry[]>([]);

  useEffect(() => {
    fetch("/api/cashier")
      .then((r) => r.json())
      .then((d) => setKhatas(d.khatas || []));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Customer Credit (Khata Ledger)</h1>
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {khatas.map((k) => (
          <div key={k.id} className="p-4 flex items-center justify-between text-sm">
            <div>
              <div className="font-semibold text-slate-900">{k.customerName}</div>
              <div className="text-xs text-slate-500">{k.customerPhone}</div>
            </div>
            <span className="font-bold text-amber-700">Due: {formatInr(k.balanceDueInr)}</span>
          </div>
        ))}
        {khatas.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">
            No pending Khata balances. Bill with KHATA in POS to record credit.
          </div>
        )}
      </div>
    </div>
  );
}
