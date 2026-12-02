"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface OwnerOrder {
  id: string;
  orderNumber: string;
  channel: string;
  status: string;
  customerName: string;
  customerPhone: string;
  totalInr: number;
  items: Array<{ id: string; productName: string; qty: number; unit: string }>;
}

export default function OwnerOrdersPage() {
  const [orders, setOrders] = useState<OwnerOrder[]>([]);
  const [riders, setRiders] = useState<Array<{ userId: string; name: string }>>([]);
  const [selectedRiders, setSelectedRiders] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/owner");
    if (res.ok) {
      const d = await res.json();
      setOrders(d.orders || []);
      setRiders(
        (d.staff || []).filter((s: { role: string }) => s.role === "RIDER" || s.role === "OWNER")
      );
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(orderId: string, action: string, riderUserId?: string) {
    await fetch("/api/owner", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action, riderUserId }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">All Store Orders (NFC/QR & POS)</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-2.5">
            <div className="flex justify-between">
              <div>
                <span className="font-mono font-bold text-slate-900">{o.orderNumber}</span>{" "}
                <span className="text-xs px-2 py-0.5 rounded bg-blue-50 text-blue-700">
                  {o.channel}
                </span>
                <div className="text-xs text-slate-500 mt-0.5">
                  {o.customerName} • {o.customerPhone}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold">{formatInr(o.totalInr)}</div>
                <span className="text-xs text-amber-700 font-semibold">{o.status}</span>
              </div>
            </div>

            <div className="text-xs text-slate-600 bg-slate-50 p-2 rounded-lg">
              {o.items.map((it) => `${it.qty}× ${it.productName}`).join(", ")}
            </div>

            {o.channel !== "POS" && (
              <div className="flex gap-2 pt-1">
                {o.status === "PLACED" && (
                  <button
                    onClick={() => act(o.id, "ACCEPT")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Accept
                  </button>
                )}
                {o.status === "ACCEPTED" && (
                  <button
                    onClick={() => act(o.id, "START_PICKING")}
                    className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                  >
                    Start Picking
                  </button>
                )}
                {o.status === "PICKING" && (
                  <button
                    onClick={() => act(o.id, "MARK_PACKED")}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                  >
                    Mark Packed
                  </button>
                )}
                {o.status === "PACKED" && (
                  <div className="flex gap-2 w-full">
                    <select
                      value={selectedRiders[o.id] || riders[0]?.userId || ""}
                      onChange={(e) =>
                        setSelectedRiders((p) => ({ ...p, [o.id]: e.target.value }))
                      }
                      className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                    >
                      {riders.map((r) => (
                        <option key={r.userId} value={r.userId}>
                          {r.name}
                        </option>
                      ))}
                    </select>
                    <button
                      onClick={() =>
                        act(o.id, "ASSIGN_RIDER", selectedRiders[o.id] || riders[0]?.userId)
                      }
                      className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Dispatch
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
