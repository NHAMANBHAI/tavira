"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

export default function ManagerDeliveryPage() {
  const [riders, setRiders] = useState<Array<{ userId: string; name: string; phone: string; codPending: number }>>([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/manager");
    if (res.ok) {
      const d = await res.json();
      const staffRiders = (d.staff || []).filter(
        (s: { role: string }) => s.role === "RIDER" || s.role === "OWNER"
      );
      const orders = d.orders || [];
      setRiders(
        staffRiders.map((r: { userId: string; name: string; phone: string }) => ({
          ...r,
          codPending: orders
            .filter(
              (o: { riderUserId: string; paymentStatus: string }) =>
                o.riderUserId === r.userId && o.paymentStatus === "COD_COLLECTED"
            )
            .reduce((s: number, o: { totalInr: number }) => s + o.totalInr, 0),
        }))
      );
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function settle(riderUserId: string, amountInr: number) {
    await fetch("/api/manager", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "SETTLE_RIDER_COD", riderUserId, amountInr }),
    });
    load();
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-bold text-slate-900">Rider COD Settlements</h1>
      <div className="bg-white border border-slate-200 rounded-2xl p-5 divide-y divide-slate-100">
        {riders.map((r) => (
          <div key={r.userId} className="py-3 flex items-center justify-between text-sm">
            <div>
              <div className="font-semibold">{r.name}</div>
              <div className="text-xs text-slate-500">{r.phone}</div>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold">Pending: {formatInr(r.codPending)}</span>
              {r.codPending > 0 && (
                <button
                  onClick={() => settle(r.userId, r.codPending)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  Mark Settled
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
