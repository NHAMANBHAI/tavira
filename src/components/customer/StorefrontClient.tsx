"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  ShoppingBag,
  Plus,
  Minus,
  CheckCircle2,
  MapPin,
  Phone,
  SmartphoneNfc,
  ClipboardList,
  X,
  ArrowLeft,
} from "lucide-react";
import { formatInr } from "@/lib/format";

interface StoreInfo {
  id: string;
  name: string;
  slug: string;
  address: string;
  city: string;
  pincode: string;
  phone: string;
  upiId: string | null;
  isOpen: boolean;
  deliveryFeeInr: number;
  freeDeliveryAboveInr: number;
  businessName: string;
}

interface StoreProductItem {
  id: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  aisle: string;
  mrpInr: number;
  sellingPriceInr: number;
  gstRate: number;
  availableQty: number;
  inStock: boolean;
}

export function StorefrontClient({
  store,
  products,
  initialCategory,
  nfcTagCode,
}: {
  store: StoreInfo;
  products: StoreProductItem[];
  initialCategory: string;
  nfcTagCode: string | null;
}) {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState(initialCategory || "All");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CASH">("UPI");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: string;
    totalInr: number;
    deliveryOtp: string | null;
  } | null>(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(products.map((p) => p.category)));
    return ["All", ...unique];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesCat = selectedCategory === "All" || p.category === selectedCategory;
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.barcode.includes(q);
      return matchesCat && matchesSearch;
    });
  }, [products, selectedCategory, search]);

  const cartDetails = useMemo(() => {
    const items: Array<{ product: StoreProductItem; qty: number; lineTotal: number }> = [];
    let itemCount = 0;
    let subtotal = 0;
    for (const p of products) {
      const qty = cart[p.id] || 0;
      if (qty > 0) {
        const lineTotal = qty * p.sellingPriceInr;
        items.push({ product: p, qty, lineTotal });
        itemCount += qty;
        subtotal += lineTotal;
      }
    }
    const deliveryFee =
      subtotal === 0 || subtotal >= store.freeDeliveryAboveInr ? 0 : store.deliveryFeeInr;
    return { items, itemCount, subtotal, deliveryFee, total: subtotal + deliveryFee };
  }, [cart, products, store]);

  function updateQty(product: StoreProductItem, delta: number) {
    setCart((prev) => {
      const next = (prev[product.id] || 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      }
      if (next > product.availableQty) return prev;
      return { ...prev, [product.id]: next };
    });
  }

  async function handleCheckout(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/customer/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storeSlug: store.slug,
          customerName,
          customerPhone,
          deliveryAddress,
          paymentMethod,
          nfcTagCode,
          notes,
          items: cartDetails.items.map((i) => ({ storeProductId: i.product.id, qty: i.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Could not place order");
        return;
      }
      setPlacedOrder({
        orderNumber: data.order.orderNumber,
        totalInr: data.order.totalInr,
        deliveryOtp: data.order.deliveryOtp,
      });
      setCart({});
      setCheckoutOpen(false);
    } catch {
      setErrorMsg("Network error while placing order");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Link href="/" className="text-slate-400 hover:text-slate-700 p-1 -ml-1 rounded-md">
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <h1 className="text-lg font-bold text-slate-900 truncate">{store.name}</h1>
              <span
                className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                  store.isOpen
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "bg-red-50 text-red-700 border border-red-200"
                }`}
              >
                {store.isOpen ? "Open" : "Closed"}
              </span>
            </div>
            <p className="text-xs text-slate-500 flex items-center gap-2 mt-0.5 truncate">
              <span className="inline-flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5" /> {store.address}, {store.city}
              </span>
              {nfcTagCode && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-medium">
                  <SmartphoneNfc className="w-3 h-3" /> Tag: {nfcTagCode}
                </span>
              )}
            </p>
          </div>

          <Link
            href="/customer/orders"
            className="shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <ClipboardList className="w-4 h-4 text-emerald-600" /> My Orders
          </Link>
        </div>

        <div className="max-w-5xl mx-auto px-4 pb-3 space-y-2.5">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search milk, atta, oil, rice, snacks..."
              className="w-full pl-9 pr-4 py-2.5 text-sm bg-slate-100 border border-transparent focus:bg-white focus:border-emerald-500 rounded-xl outline-none"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto pb-1">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                  selectedCategory === cat
                    ? "bg-emerald-600 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="max-w-5xl mx-auto px-4 pt-4">
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl px-4 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2">
          <span>
            Free delivery above <strong>{formatInr(store.freeDeliveryAboveInr)}</strong> (otherwise{" "}
            {formatInr(store.deliveryFeeInr)})
          </span>
          <span className="inline-flex items-center gap-1 text-emerald-800">
            <Phone className="w-3.5 h-3.5" /> Store Help: {store.phone}
          </span>
        </div>
      </div>

      <main className="max-w-5xl mx-auto px-4 py-4">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {filteredProducts.map((product) => {
            const qty = cart[product.id] || 0;
            const discountPct =
              product.mrpInr > product.sellingPriceInr
                ? Math.round(
                    ((product.mrpInr - product.sellingPriceInr) / product.mrpInr) * 100
                  )
                : 0;

            return (
              <div
                key={product.id}
                className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-col justify-between shadow-xs"
              >
                <div>
                  <div className="flex items-start justify-between gap-1 mb-2">
                    <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-slate-100 text-slate-600">
                      {product.category}
                    </span>
                    {discountPct > 0 && (
                      <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                        {discountPct}% OFF
                      </span>
                    )}
                  </div>
                  <h3 className="text-sm font-semibold text-slate-900 leading-snug line-clamp-2">
                    {product.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    {product.unit} • Aisle {product.aisle}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
                  <div>
                    <div className="text-base font-bold text-slate-900">
                      {formatInr(product.sellingPriceInr)}
                    </div>
                    {product.mrpInr > product.sellingPriceInr && (
                      <div className="text-xs text-slate-400 line-through">
                        {formatInr(product.mrpInr)}
                      </div>
                    )}
                  </div>

                  {!product.inStock ? (
                    <span className="text-xs font-medium text-red-600 bg-red-50 px-2.5 py-1.5 rounded-lg">
                      Out of stock
                    </span>
                  ) : qty === 0 ? (
                    <button
                      onClick={() => updateQty(product, 1)}
                      className="px-3.5 py-1.5 rounded-lg border border-emerald-600 text-emerald-700 font-semibold text-xs hover:bg-emerald-50"
                    >
                      + ADD
                    </button>
                  ) : (
                    <div className="inline-flex items-center bg-emerald-600 text-white rounded-lg overflow-hidden">
                      <button
                        onClick={() => updateQty(product, -1)}
                        className="px-2 py-1.5 hover:bg-emerald-700"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2 text-xs font-semibold">{qty}</span>
                      <button
                        onClick={() => updateQty(product, 1)}
                        className="px-2 py-1.5 hover:bg-emerald-700"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {cartDetails.itemCount > 0 && (
        <div className="fixed bottom-4 left-0 right-0 z-30 px-4">
          <div className="max-w-2xl mx-auto bg-emerald-600 text-white rounded-2xl shadow-lg px-4 py-3 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-700 flex items-center justify-center">
                <ShoppingBag className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-emerald-100">
                  {cartDetails.itemCount} item{cartDetails.itemCount > 1 ? "s" : ""} in cart
                </div>
                <div className="text-base font-bold">{formatInr(cartDetails.total)}</div>
              </div>
            </div>

            <button
              onClick={() => setCheckoutOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white text-emerald-700 font-semibold text-sm hover:bg-emerald-50"
            >
              Checkout →
            </button>
          </div>
        </div>
      )}

      {checkoutOpen && (
        <div className="fixed inset-0 z-40 bg-slate-900/50 flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-white w-full sm:max-w-lg rounded-t-2xl sm:rounded-2xl max-h-[92vh] overflow-y-auto shadow-xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white">
              <h2 className="text-lg font-bold text-slate-900">Complete Your Order</h2>
              <button
                onClick={() => setCheckoutOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCheckout} className="p-5 space-y-4">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2 text-sm">
                {cartDetails.items.map(({ product, qty, lineTotal }) => (
                  <div key={product.id} className="flex justify-between gap-2">
                    <span className="text-slate-700">
                      {qty} × {product.name} ({product.unit})
                    </span>
                    <span className="font-medium text-slate-900">{formatInr(lineTotal)}</span>
                  </div>
                ))}
                <div className="border-t border-slate-200 pt-2 flex justify-between text-xs text-slate-600">
                  <span>Delivery Fee</span>
                  <span>
                    {cartDetails.deliveryFee === 0 ? "FREE" : formatInr(cartDetails.deliveryFee)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-base text-slate-900">
                  <span>Grand Total (incl. GST)</span>
                  <span>{formatInr(cartDetails.total)}</span>
                </div>
              </div>

              {errorMsg && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {errorMsg}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name *"
                  className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
                <input
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Mobile Number *"
                  className="px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
                />
              </div>

              <textarea
                required
                rows={2}
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Delivery Address (Flat No, Street, Landmark) *"
                className="w-full px-3 py-2.5 text-sm border border-slate-300 rounded-xl"
              />

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setPaymentMethod("UPI")}
                  className={`p-3 rounded-xl border text-left text-sm font-medium ${
                    paymentMethod === "UPI"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  UPI (GPay / PhonePe)
                </button>
                <button
                  type="button"
                  onClick={() => setPaymentMethod("CASH")}
                  className={`p-3 rounded-xl border text-left text-sm font-medium ${
                    paymentMethod === "CASH"
                      ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                      : "border-slate-200 text-slate-700"
                  }`}
                >
                  Cash on Delivery
                </button>
              </div>

              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Delivery Note (Optional)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3 rounded-xl bg-emerald-600 text-white font-semibold text-sm hover:bg-emerald-700"
              >
                {submitting ? "Placing Order..." : `Place Order • ${formatInr(cartDetails.total)}`}
              </button>
            </form>
          </div>
        </div>
      )}

      {placedOrder && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-md w-full rounded-2xl p-6 text-center shadow-xl">
            <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-3">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">Order Sent to Store!</h2>
            <p className="text-sm text-slate-600 mt-1">
              Order <span className="font-mono font-semibold">{placedOrder.orderNumber}</span> for{" "}
              <strong>{formatInr(placedOrder.totalInr)}</strong> is confirmed.
            </p>
            {placedOrder.deliveryOtp && (
              <div className="my-4 p-4 rounded-xl bg-amber-50 border border-amber-200">
                <div className="text-xs font-medium text-amber-800 uppercase">Delivery OTP</div>
                <div className="text-3xl font-mono font-bold text-amber-900 tracking-widest mt-1">
                  {placedOrder.deliveryOtp}
                </div>
              </div>
            )}
            <div className="flex gap-2.5 mt-5">
              <Link
                href={`/customer/orders?orderNumber=${encodeURIComponent(placedOrder.orderNumber)}`}
                className="flex-1 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
              >
                Track Order
              </Link>
              <button
                onClick={() => setPlacedOrder(null)}
                className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-semibold"
              >
                Continue
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
