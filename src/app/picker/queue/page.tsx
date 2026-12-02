"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface PickerOrder {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerPhone: string;
  totalInr: number;
  items: Array<{
    id: string;
    productName: string;
    unit: string;
    qty: number;
    isUnavailable: boolean;
  }>;
}

export default function PickerQueuePage() {
  const [orders, setOrders] = useState<PickerOrder[]>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/picker");
    if (res.ok) {
      const json = await res.json();
      setOrders((json.orders || []).filter((o: PickerOrder) => o.status !== "PACKED"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(orderId: string, action: string, orderItemId?: string) {
    await fetch("/api/picker", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action, orderItemId, bagCount: 1 }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Active Picking Queue</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-start border-b border-slate-100 pb-2">
              <div>
                <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
                <div className="text-xs text-slate-500">
                  {o.customerName} • {o.customerPhone}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-semibold">
                  {o.status}
                </span>
                <div className="font-bold text-sm mt-1">{formatInr(o.totalInr)}</div>
              </div>
            </div>

            <div className="space-y-1.5">
              {o.items.map((it) => (
                <div
                  key={it.id}
                  className="flex items-center justify-between text-xs bg-slate-50 px-3 py-2 rounded-lg"
                >
                  <span className={it.isUnavailable ? "line-through text-slate-400" : ""}>
                    <strong>{it.qty}×</strong> {it.productName} ({it.unit})
                  </span>
                  {["ACCEPTED", "PICKING"].includes(o.status) && (
                    <button
                      onClick={() => act(o.id, "TOGGLE_ITEM_UNAVAILABLE", it.id)}
                      className="text-amber-700 hover:underline"
                    >
                      {it.isUnavailable ? "Restore" : "Unavailable"}
                    </button>
                  )}
                </div>
              ))}
            </div>

            <div className="flex gap-2 pt-1">
              {o.status === "PLACED" && (
                <button
                  onClick={() => act(o.id, "ACCEPT")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Accept Order
                </button>
              )}
              {o.status === "ACCEPTED" && (
                <button
                  onClick={() => act(o.id, "START_PICKING")}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  Start Picking
                </button>
              )}
              {o.status === "PICKING" && (
                <button
                  onClick={() => act(o.id, "MARK_PACKED")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                >
                  Mark Packed (1 Bag)
                </button>
              )}
            </div>
          </div>
        ))}
        {orders.length === 0 && (
          <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            No pending orders to pick right now.
          </div>
        )}
      </div>
    </div>
  );
}
