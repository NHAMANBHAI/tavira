"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface StoreProd {
  id: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  aisle: string;
  mrpInr: number;
  sellingPriceInr: number;
  costPriceInr: number;
  gstRate: number;
  availableQty: number;
  reservedQty: number;
}

interface MasterProd {
  id: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  mrpInr: number;
  gstRate: number;
}

export default function OwnerProductsPage() {
  const [products, setProducts] = useState<StoreProd[]>([]);
  const [master, setMaster] = useState<MasterProd[]>([]);
  const [form, setForm] = useState({
    barcode: "",
    name: "",
    category: "Staples & Grains",
    unit: "1 kg",
    aisle: "A1",
    mrpInr: "",
    sellingPriceInr: "",
    costPriceInr: "",
    gstRate: "5",
    stockQty: "20",
  });

  const load = useCallback(async () => {
    const res = await fetch("/api/owner");
    if (res.ok) {
      const d = await res.json();
      setProducts(d.products || []);
      setMaster(d.masterProducts || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "SAVE_PRODUCT",
        barcode: form.barcode,
        name: form.name,
        category: form.category,
        unit: form.unit,
        aisle: form.aisle,
        mrpInr: Number(form.mrpInr),
        sellingPriceInr: Number(form.sellingPriceInr),
        costPriceInr: Number(form.costPriceInr),
        gstRate: Number(form.gstRate),
        stockQty: Number(form.stockQty),
      }),
    });
    setForm({
      barcode: "",
      name: "",
      category: "Staples & Grains",
      unit: "1 kg",
      aisle: "A1",
      mrpInr: "",
      sellingPriceInr: "",
      costPriceInr: "",
      gstRate: "5",
      stockQty: "20",
    });
    load();
  }

  async function importMaster(m: MasterProd) {
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "SAVE_PRODUCT",
        masterProductId: m.id,
        barcode: m.barcode,
        name: m.name,
        category: m.category,
        unit: m.unit,
        aisle: "A1",
        mrpInr: m.mrpInr,
        sellingPriceInr: m.mrpInr,
        costPriceInr: Number((m.mrpInr * 0.85).toFixed(2)),
        gstRate: m.gstRate,
        stockQty: 25,
      }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Products & Pricing</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={save}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <h2 className="font-bold text-slate-900">Add / Update Item</h2>
          <div className="grid grid-cols-2 gap-2 text-sm">
            <input
              required
              placeholder="Barcode"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Product Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Unit"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              type="number"
              placeholder="MRP ₹"
              value={form.mrpInr}
              onChange={(e) => setForm({ ...form, mrpInr: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              type="number"
              placeholder="Selling ₹"
              value={form.sellingPriceInr}
              onChange={(e) => setForm({ ...form, sellingPriceInr: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              type="number"
              placeholder="Cost ₹"
              value={form.costPriceInr}
              onChange={(e) => setForm({ ...form, costPriceInr: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              type="number"
              placeholder="Stock Qty"
              value={form.stockQty}
              onChange={(e) => setForm({ ...form, stockQty: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
            Save Product
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5">
          <h2 className="font-bold text-slate-900 mb-3">Import from Master Catalog</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto">
            {master.map((m) => (
              <div
                key={m.id}
                className="border border-slate-200 rounded-xl p-3 flex items-center justify-between text-xs"
              >
                <div>
                  <div className="font-semibold text-slate-900">{m.name}</div>
                  <div className="text-slate-500">
                    {m.unit} • MRP {formatInr(m.mrpInr)}
                  </div>
                </div>
                <button
                  onClick={() => importMaster(m)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white font-semibold"
                >
                  Import
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-xs text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Barcode</th>
              <th className="px-4 py-3">Selling / MRP</th>
              <th className="px-4 py-3">GST</th>
              <th className="px-4 py-3">Stock</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {products.map((p) => (
              <tr key={p.id}>
                <td className="px-4 py-3">
                  <div className="font-medium text-slate-900">{p.name}</div>
                  <div className="text-xs text-slate-500">
                    {p.category} • {p.unit}
                  </div>
                </td>
                <td className="px-4 py-3 font-mono text-xs">{p.barcode}</td>
                <td className="px-4 py-3 font-semibold">
                  {formatInr(p.sellingPriceInr)}{" "}
                  <span className="text-xs text-slate-400 line-through">
                    {formatInr(p.mrpInr)}
                  </span>
                </td>
                <td className="px-4 py-3 text-xs">{p.gstRate}%</td>
                <td className="px-4 py-3 text-xs font-semibold">
                  {p.availableQty} ({p.reservedQty} reserved)
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
