"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { formatInr } from "@/lib/format";

interface OwnerOverview {
  store: { name: string; slug: string; city: string; owner: { businessName: string; plan: { name: string } } };
  metrics: {
    posSalesInr: number;
    onlineSalesInr: number;
    totalSalesInr: number;
    gstCollectedInr: number;
    pendingOrdersCount: number;
    lowStockCount: number;
    expiringSoonCount: number;
    productCount: number;
  };
  orders: Array<{
    id: string;
    orderNumber: string;
    channel: string;
    status: string;
    customerName: string;
    totalInr: number;
  }>;
}

export default function OwnerDashboardPage() {
  const [data, setData] = useState<OwnerOverview | null>(null);

  useEffect(() => {
    fetch("/api/owner")
      .then((r) => r.json())
      .then(setData);
  }, []);

  if (!data) return <div className="text-sm text-slate-500">Loading owner dashboard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {data.store.owner.businessName} — {data.store.name}
          </h1>
          <p className="text-xs text-slate-500">
            Plan: {data.store.owner.plan.name} • {data.store.city}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/owner/pos"
            className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
          >
            Open POS Counter
          </Link>
          <Link
            href={`/customer/store/${data.store.slug}`}
            target="_blank"
            className="px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700"
          >
            View NFC/QR Store ↗
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Revenue (INR)</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatInr(data.metrics.totalSalesInr)}
          </div>
          <div className="text-xs text-slate-500 mt-1">
            POS {formatInr(data.metrics.posSalesInr)} • NFC/QR{" "}
            {formatInr(data.metrics.onlineSalesInr)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Pending Online Orders</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {data.metrics.pendingOrdersCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">GST Collected: {formatInr(data.metrics.gstCollectedInr)}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Low Stock Items</div>
          <div className="text-2xl font-bold text-amber-600 mt-1">
            {data.metrics.lowStockCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Out of {data.metrics.productCount} SKUs</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Expiring Soon (15d)</div>
          <div className="text-2xl font-bold text-red-600 mt-1">
            {data.metrics.expiringSoonCount}
          </div>
          <div className="text-xs text-slate-500 mt-1">Review batch expiry</div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="text-base font-bold text-slate-900 mb-3">Recent Transactions (POS + NFC/QR)</h2>
        <div className="divide-y divide-slate-100 text-sm">
          {data.orders.slice(0, 8).map((o) => (
            <div key={o.id} className="py-2.5 flex items-center justify-between">
              <div>
                <span className="font-mono font-semibold text-slate-900">{o.orderNumber}</span>{" "}
                <span className="text-xs text-slate-500">({o.channel})</span>
                <div className="text-xs text-slate-500">{o.customerName}</div>
              </div>
              <div className="text-right">
                <div className="font-bold">{formatInr(o.totalInr)}</div>
                <span className="text-[11px] px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                  {o.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
