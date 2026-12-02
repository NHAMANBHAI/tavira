"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Search, PackageCheck, Truck, Clock } from "lucide-react";
import { formatInr } from "@/lib/format";

interface TrackedOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  totalInr: number;
  deliveryOtp: string | null;
  createdAt: string;
  store: { name: string; slug: string; phone: string };
  rider: { name: string; phone: string } | null;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    qty: number;
    lineTotalInr: number;
    isUnavailable: boolean;
  }>;
}

function OrdersContent() {
  const searchParams = useSearchParams();
  const initialOrderNo = searchParams.get("orderNumber") || "";
  const [query, setQuery] = useState(initialOrderNo || "9800000001");
  const [orders, setOrders] = useState<TrackedOrder[]>([]);
  const [loading, setLoading] = useState(false);

  async function lookupOrders(searchText: string) {
    if (!searchText.trim()) return;
    setLoading(true);
    try {
      const param =
        searchText.trim().startsWith("ORD-") || searchText.trim().startsWith("POS-")
          ? `orderNumber=${encodeURIComponent(searchText.trim())}`
          : `phone=${encodeURIComponent(searchText.trim())}`;
      const res = await fetch(`/api/customer/orders?${param}`);
      const data = await res.json();
      setOrders(data.orders || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    lookupOrders(query);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link href="/" className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600">
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <h1 className="text-lg font-bold text-slate-900">Customer Order Tracker</h1>
            <p className="text-xs text-slate-500">
              Search by phone number or order number (demo: 9800000001)
            </p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupOrders(query);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Phone number or ORD-1001"
              className="w-full pl-9 pr-4 py-2.5 bg-white border border-slate-300 rounded-xl text-sm"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
          >
            {loading ? "Checking..." : "Track"}
          </button>
        </form>

        <div className="space-y-4">
          {orders.map((order) => (
            <div
              key={order.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900">{order.orderNumber}</span>
                    <span className="text-xs px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold border border-emerald-200">
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{order.store.name}</p>
                </div>
                <div className="text-right">
                  <div className="text-base font-bold text-slate-900">
                    {formatInr(order.totalInr)}
                  </div>
                  <div className="text-xs text-slate-500">
                    {order.paymentMethod} ({order.paymentStatus})
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-sm">
                {order.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-slate-700">
                    <span className={item.isUnavailable ? "line-through text-slate-400" : ""}>
                      {item.qty} × {item.productName} ({item.unit})
                    </span>
                    <span>{formatInr(item.lineTotalInr)}</span>
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
                {order.rider ? (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Truck className="w-4 h-4 text-emerald-600" /> Rider:{" "}
                    <strong>{order.rider.name}</strong> ({order.rider.phone})
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-slate-600">
                    <Clock className="w-4 h-4 text-amber-500" /> Preparing at store
                  </span>
                )}

                {order.deliveryOtp && order.status !== "DELIVERED" && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 font-semibold">
                    <PackageCheck className="w-4 h-4" /> Delivery OTP: {order.deliveryOtp}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default function CustomerOrdersPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Loading...</div>}>
      <OrdersContent />
    </Suspense>
  );
}
