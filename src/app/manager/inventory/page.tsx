"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

export default function ManagerInventoryPage() {
  const [pos, setPos] = useState<
    Array<{
      id: string;
      poNumber: string;
      status: string;
      totalCostInr: number;
      supplier: { name: string };
    }>
  >([]);
  const [products, setProducts] = useState<
    Array<{ id: string; name: string; unit: string; availableQty: number; barcode: string }>
  >([]);

  const load = useCallback(async () => {
    const res = await fetch("/api/manager");
    if (res.ok) {
      const d = await res.json();
      setPos(d.erp?.purchaseOrders || []);
      setProducts(d.products || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function receiveGrn(purchaseOrderId: string) {
    await fetch("/api/manager", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "RECEIVE_PO", purchaseOrderId }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Inventory & GRN Stock-In</h1>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-slate-900">Pending & Recent Purchase Orders</h2>
        {pos.map((po) => (
          <div key={po.id} className="flex justify-between items-center py-2 border-b border-slate-100 text-sm">
            <div>
              <div className="font-semibold">
                {po.poNumber} • {po.supplier.name}
              </div>
              <div className="text-xs text-slate-500">Total: {formatInr(po.totalCostInr)}</div>
            </div>
            {po.status === "RECEIVED" ? (
              <span className="text-xs px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">
                Received
              </span>
            ) : (
              <button
                onClick={() => receiveGrn(po.id)}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
              >
                Receive Stock (GRN)
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-bold text-slate-900 mb-3">Live Store Stock</h2>
        <div className="divide-y divide-slate-100 text-sm">
          {products.map((p) => (
            <div key={p.id} className="py-2 flex justify-between">
              <span>
                {p.name} ({p.unit})
              </span>
              <span className="font-semibold">{p.availableQty} available</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
