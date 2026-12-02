"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { formatInr } from "@/lib/format";
import { Printer } from "lucide-react";

interface ProductItem {
  id: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  sellingPriceInr: number;
  availableQty: number;
}

export default function CashierBillingPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"CASH" | "UPI" | "CARD" | "KHATA">("CASH");
  const [discount, setDiscount] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [lastBill, setLastBill] = useState<{ orderNumber: string; totalInr: number } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/cashier");
    if (res.ok) {
      const json = await res.json();
      setProducts(json.products || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, search]);

  const summary = useMemo(() => {
    const items: Array<{ product: ProductItem; qty: number; lineTotal: number }> = [];
    let subtotal = 0;
    for (const p of products) {
      const qty = cart[p.id] || 0;
      if (qty > 0) {
        const lineTotal = qty * p.sellingPriceInr;
        items.push({ product: p, qty, lineTotal });
        subtotal += lineTotal;
      }
    }
    return { items, subtotal, total: Math.max(0, subtotal - discount) };
  }, [products, cart, discount]);

  function addItem(p: ProductItem) {
    setCart((prev) => {
      const curr = prev[p.id] || 0;
      if (curr + 1 > p.availableQty) {
        setToast(`Only ${p.availableQty} left in stock`);
        return prev;
      }
      return { ...prev, [p.id]: curr + 1 };
    });
  }

  async function completeBill() {
    if (summary.items.length === 0) return;
    const res = await fetch("/api/cashier", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        customerName: customerName || undefined,
        customerPhone: customerPhone || undefined,
        paymentMethod,
        discountInr: discount,
        items: summary.items.map((i) => ({ storeProductId: i.product.id, qty: i.qty })),
      }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast(json.error || "Billing failed");
      return;
    }
    setLastBill({ orderNumber: json.order.orderNumber, totalInr: json.order.totalInr });
    setCart({});
    setCustomerName("");
    setCustomerPhone("");
    setDiscount(0);
    setToast(`Completed ${json.order.orderNumber}`);
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">POS Counter Billing</h1>
        {toast && (
          <span className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 text-white">{toast}</span>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4">
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const exact = products.find((p) => p.barcode === search.trim());
                  if (exact) {
                    addItem(exact);
                    setSearch("");
                  }
                }
              }}
              placeholder="Scan barcode (Enter) or search item..."
              className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl outline-none focus:border-emerald-600"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filtered.map((p) => (
              <button
                key={p.id}
                onClick={() => addItem(p)}
                disabled={p.availableQty <= 0}
                className="bg-white border border-slate-200 rounded-2xl p-3 text-left hover:border-emerald-500 disabled:opacity-50"
              >
                <div className="text-xs text-slate-500">{p.unit}</div>
                <div className="text-sm font-semibold text-slate-900 line-clamp-2 mt-0.5">
                  {p.name}
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-bold text-emerald-700">
                    {formatInr(p.sellingPriceInr)}
                  </span>
                  <span className="text-[11px] text-slate-500">Qty: {p.availableQty}</span>
                </div>
              </button>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4 sticky top-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="font-bold text-slate-900">Current Bill</h2>
              {lastBill && (
                <span className="text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg inline-flex items-center gap-1">
                  <Printer className="w-3.5 h-3.5" /> {lastBill.orderNumber}
                </span>
              )}
            </div>

            {summary.items.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-400">
                Tap products or scan barcode to start billing.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {summary.items.map(({ product, qty, lineTotal }) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between text-sm border-b border-slate-100 pb-2"
                  >
                    <div>
                      <div className="font-medium text-slate-900">{product.name}</div>
                      <div className="text-xs text-slate-500">
                        {formatInr(product.sellingPriceInr)} × {qty}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() =>
                          setCart((prev) => {
                            const next = (prev[product.id] || 0) - 1;
                            const copy = { ...prev };
                            if (next <= 0) delete copy[product.id];
                            else copy[product.id] = next;
                            return copy;
                          })
                        }
                        className="w-6 h-6 rounded border border-slate-300 text-xs font-bold"
                      >
                        -
                      </button>
                      <span className="w-5 text-center font-semibold">{qty}</span>
                      <button
                        onClick={() => addItem(product)}
                        className="w-6 h-6 rounded border border-slate-300 text-xs font-bold"
                      >
                        +
                      </button>
                      <span className="w-16 text-right font-semibold">{formatInr(lineTotal)}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <input
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Customer Name"
                className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
              <input
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                placeholder="Phone (req. Khata)"
                className="px-3 py-2 text-xs border border-slate-300 rounded-xl"
              />
            </div>

            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-600">Discount (₹)</span>
              <input
                type="number"
                min={0}
                value={discount}
                onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))}
                className="w-24 px-2.5 py-1 text-right border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {(["CASH", "UPI", "CARD", "KHATA"] as const).map((pm) => (
                <button
                  key={pm}
                  type="button"
                  onClick={() => setPaymentMethod(pm)}
                  className={`py-2 rounded-xl text-xs font-semibold border ${
                    paymentMethod === pm
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-slate-50 text-slate-700 border-slate-200"
                  }`}
                >
                  {pm}
                </button>
              ))}
            </div>

            <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-lg font-bold">
              <span>Total</span>
              <span>{formatInr(summary.total)}</span>
            </div>

            <button
              onClick={completeBill}
              disabled={summary.items.length === 0}
              className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700 disabled:opacity-50"
            >
              Complete Bill & Deduct Stock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
