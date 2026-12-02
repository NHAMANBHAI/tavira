"use client";

import { useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface BillItem {
  id: string;
  orderNumber: string;
  customerName: string;
  paymentMethod: string;
  totalInr: number;
  createdAt: string;
}

export default function CashierBillsPage() {
  const [bills, setBills] = useState<BillItem[]>([]);

  useEffect(() => {
    fetch("/api/cashier")
      .then((r) => r.json())
      .then((d) => setBills(d.posBills || []));
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">POS Receipt History</h1>
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {bills.map((b) => (
          <div key={b.id} className="p-4 flex items-center justify-between text-sm">
            <div>
              <div className="font-mono font-bold text-slate-900">{b.orderNumber}</div>
              <div className="text-xs text-slate-500">
                {b.customerName} • {new Date(b.createdAt).toLocaleString("en-IN")}
              </div>
            </div>
            <div className="text-right">
              <div className="font-bold text-slate-900">{formatInr(b.totalInr)}</div>
              <div className="text-xs text-slate-500">{b.paymentMethod}</div>
            </div>
          </div>
        ))}
        {bills.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">No POS bills yet.</div>
        )}
      </div>
    </div>
  );
}
