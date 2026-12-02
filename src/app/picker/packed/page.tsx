"use client";

import { useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface PackedOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  bagCount: number;
  totalInr: number;
}

export default function PickerPackedPage() {
  const [orders, setOrders] = useState<PackedOrder[]>([]);

  useEffect(() => {
    fetch("/api/picker")
      .then((r) => r.json())
      .then((d) =>
        setOrders((d.orders || []).filter((o: { status: string }) => o.status === "PACKED"))
      );
  }, []);

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Packed & Ready for Rider</h1>
      <div className="bg-white border border-slate-200 rounded-2xl divide-y divide-slate-100">
        {orders.map((o) => (
          <div key={o.id} className="p-4 flex items-center justify-between text-sm">
            <div>
              <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
              <div className="text-xs text-slate-500">
                {o.customerName} • {o.bagCount} bag(s)
              </div>
            </div>
            <span className="font-bold text-emerald-700">{formatInr(o.totalInr)}</span>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="p-8 text-center text-sm text-slate-500">No packed orders waiting.</div>
        )}
      </div>
    </div>
  );
}
