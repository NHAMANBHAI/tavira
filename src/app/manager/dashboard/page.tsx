"use client";

import { useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface ManagerOverview {
  metrics: {
    totalSalesInr: number;
    posSalesInr: number;
    onlineSalesInr: number;
    pendingOrdersCount: number;
    lowStockCount: number;
    expiringSoonCount: number;
  };
  products: Array<{ id: string; name: string; availableQty: number; reorderLevel: number }>;
}

export default function ManagerDashboardPage() {
  const [data, setData] = useState<ManagerOverview | null>(null);

  useEffect(() => {
    fetch("/api/manager")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <div className="text-sm text-slate-500">Loading manager dashboard...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Store Manager Overview</h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Store Sales</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatInr(data.metrics.totalSalesInr)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            POS {formatInr(data.metrics.posSalesInr)} • Online{" "}
            {formatInr(data.metrics.onlineSalesInr)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Active Orders</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {data.metrics.pendingOrdersCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Low Stock Alerts</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {data.metrics.lowStockCount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Expiring Soon (15d)</div>
          <div className="text-2xl font-bold text-red-600 mt-1">
            {data.metrics.expiringSoonCount}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="text-base font-bold text-slate-900 mb-3">Low Stock Items</h2>
        <div className="divide-y divide-slate-100 text-sm">
          {data.products
            .filter((p) => p.availableQty <= p.reorderLevel)
            .map((p) => (
              <div key={p.id} className="py-2 flex justify-between">
                <span>{p.name}</span>
                <span className="text-amber-700 font-semibold">{p.availableQty} left</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );
}
