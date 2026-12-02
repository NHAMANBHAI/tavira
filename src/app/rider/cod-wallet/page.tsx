"use client";

import { useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

export default function RiderCodWalletPage() {
  const [codPending, setCodPending] = useState(0);
  const [settlements, setSettlements] = useState<
    Array<{ id: string; collectedCodInr: number; settledAt: string; settledBy: { name: string } }>
  >([]);

  useEffect(() => {
    fetch("/api/rider")
      .then((r) => r.json())
      .then((d) => {
        setCodPending(d.codPendingInr || 0);
        setSettlements(d.settlements || []);
      });
  }, []);

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-bold text-slate-900">COD Wallet & Settlements</h1>
      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <div className="text-xs text-slate-500">Cash in Hand (Pending Settlement to Store)</div>
        <div className="text-3xl font-bold text-amber-700 mt-1">{formatInr(codPending)}</div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="text-base font-bold text-slate-900 mb-3">Settlement History</h2>
        <div className="divide-y divide-slate-100 text-sm">
          {settlements.map((s) => (
            <div key={s.id} className="py-2.5 flex justify-between">
              <div>
                <div className="font-semibold">{formatInr(s.collectedCodInr)}</div>
                <div className="text-xs text-slate-500">Settled with {s.settledBy.name}</div>
              </div>
              <div className="text-xs text-slate-500">
                {new Date(s.settledAt).toLocaleString("en-IN")}
              </div>
            </div>
          ))}
          {settlements.length === 0 && (
            <div className="py-6 text-center text-slate-500 text-sm">No settlements yet.</div>
          )}
        </div>
      </div>
    </div>
  );
}
