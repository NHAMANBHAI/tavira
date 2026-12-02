"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

export default function ManagerOrdersPage() {
  const [orders, setOrders] = useState<
    Array<{
      id: string;
      orderNumber: string;
      channel: string;
      status: string;
      customerName: string;
      totalInr: number;
    }>
  >([]);
  const [riders, setRiders] = useState<Array<{ userId: string; name: string; role: string }>>([]);
  const [selectedRiders, setSelectedRiders] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const res = await fetch("/api/manager");
    if (res.ok) {
      const d = await res.json();
      setOrders(d.orders || []);
      setRiders((d.staff || []).filter((s: { role: string }) => s.role === "RIDER" || s.role === "OWNER"));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(orderId: string, action: string, riderUserId?: string) {
    await fetch("/api/manager", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action, riderUserId }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Manage Store Orders</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {orders.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex justify-between">
              <div>
                <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
                <div className="text-xs text-slate-500">
                  {o.customerName} • {o.channel}
                </div>
              </div>
              <div className="text-right">
                <span className="text-xs px-2 py-0.5 rounded bg-slate-100 font-semibold">
                  {o.status}
                </span>
                <div className="font-bold text-sm mt-1">{formatInr(o.totalInr)}</div>
              </div>
            </div>

            {o.status === "PLACED" && (
              <button
                onClick={() => act(o.id, "ACCEPT")}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                Accept Order
              </button>
            )}
            {o.status === "PACKED" && (
              <div className="flex gap-2">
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
                  Dispatch Rider
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
