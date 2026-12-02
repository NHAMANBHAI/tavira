"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

export default function OwnerErpPage() {
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string; phone: string }>>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [pos, setPos] = useState<
    Array<{ id: string; poNumber: string; status: string; totalCostInr: number; supplier: { name: string } }>
  >([]);
  const [movements, setMovements] = useState<
    Array<{ id: string; type: string; qtyDelta: number; note: string | null; storeProduct: { name: string } }>
  >([]);

  const [supForm, setSupForm] = useState({ name: "", phone: "", gstin: "" });
  const [poForm, setPoForm] = useState({ supplierId: "", storeProductId: "", qty: "10", unitCostInr: "" });

  const load = useCallback(async () => {
    const res = await fetch("/api/owner");
    if (res.ok) {
      const d = await res.json();
      setSuppliers(d.erp?.suppliers || []);
      setPos(d.erp?.purchaseOrders || []);
      setMovements(d.erp?.movements || []);
      setProducts(d.products || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addSupplier(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "CREATE_SUPPLIER", ...supForm }),
    });
    setSupForm({ name: "", phone: "", gstin: "" });
    load();
  }

  async function addPo(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "CREATE_PO",
        supplierId: poForm.supplierId,
        storeProductId: poForm.storeProductId,
        qty: Number(poForm.qty),
        unitCostInr: Number(poForm.unitCostInr),
      }),
    });
    setPoForm({ supplierId: "", storeProductId: "", qty: "10", unitCostInr: "" });
    load();
  }

  async function receiveGrn(purchaseOrderId: string) {
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "RECEIVE_PO", purchaseOrderId }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">ERP, Suppliers & Purchase Orders</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form onSubmit={addSupplier} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-slate-900">Add Supplier</h2>
          <div className="grid grid-cols-3 gap-2 text-sm">
            <input
              required
              placeholder="Name"
              value={supForm.name}
              onChange={(e) => setSupForm({ ...supForm, name: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Phone"
              value={supForm.phone}
              onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              placeholder="GSTIN"
              value={supForm.gstin}
              onChange={(e) => setSupForm({ ...supForm, gstin: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <button className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
            Save Supplier
          </button>
        </form>

        <form onSubmit={addPo} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-slate-900">Create Purchase Order</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <select
              required
              value={poForm.supplierId}
              onChange={(e) => setPoForm({ ...poForm, supplierId: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Supplier</option>
              {suppliers.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <select
              required
              value={poForm.storeProductId}
              onChange={(e) => setPoForm({ ...poForm, storeProductId: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl bg-white"
            >
              <option value="">Product</option>
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <input
              required
              type="number"
              placeholder="Qty"
              value={poForm.qty}
              onChange={(e) => setPoForm({ ...poForm, qty: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              type="number"
              placeholder="Unit Cost ₹"
              value={poForm.unitCostInr}
              onChange={(e) => setPoForm({ ...poForm, unitCostInr: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <button className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
            Create PO
          </button>
        </form>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
        <h2 className="font-bold text-slate-900">Purchase Orders</h2>
        {pos.map((po) => (
          <div key={po.id} className="flex justify-between items-center py-2 border-b border-slate-100 text-sm">
            <div>
              <span className="font-semibold">{po.poNumber}</span> • {po.supplier.name}
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold">{formatInr(po.totalCostInr)}</span>
              {po.status === "RECEIVED" ? (
                <span className="text-xs px-2 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">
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
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-bold text-slate-900 mb-3">Stock Movement Ledger</h2>
        <div className="divide-y divide-slate-100 text-xs">
          {movements.map((m) => (
            <div key={m.id} className="py-2 flex justify-between">
              <div>
                <strong>{m.storeProduct.name}</strong> •{" "}
                <span className="font-mono bg-slate-100 px-1.5 py-0.5 rounded">{m.type}</span>{" "}
                <span className="text-slate-500">{m.note}</span>
              </div>
              <span className={m.qtyDelta >= 0 ? "text-emerald-700 font-bold" : "text-red-600 font-bold"}>
                {m.qtyDelta >= 0 ? `+${m.qtyDelta}` : m.qtyDelta}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
