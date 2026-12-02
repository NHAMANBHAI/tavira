"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  SmartphoneNfc,
  QrCode,
  ShieldCheck,
  Store,
  ShoppingCart,
  ClipboardList,
  Truck,
  ArrowRight,
  LogIn,
  Boxes,
  TrendingUp,
  Users,
  Repeat,
  CheckCircle2,
  X,
} from "lucide-react";

const DEMO_ACCOUNTS = [
  { label: "1. Super Admin", sub: "/super-admin/dashboard", phone: "9000000001", badge: "Root" },
  { label: "2. Platform Admin", sub: "/admin/dashboard", phone: "9000000002", badge: "Ops" },
  { label: "3. Store Owner (FreshMart)", sub: "/owner/dashboard", phone: "9100000001", badge: "Owner 1" },
  { label: "4. Store Owner (DailyNeeds)", sub: "/owner/dashboard", phone: "9200000001", badge: "Owner 2" },
  { label: "5. Store Manager", sub: "/manager/dashboard", phone: "9100000002", badge: "Manager" },
  { label: "6. POS Cashier", sub: "/cashier/billing", phone: "9100000003", badge: "Cashier" },
  { label: "7. Order Picker", sub: "/picker/queue", phone: "9100000004", badge: "Picker" },
  { label: "8. Delivery Rider", sub: "/rider/deliveries", phone: "9100000005", badge: "Rider" },
];

export function HomeAuthClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [phone, setPhone] = useState("9100000001");
  const [password, setPassword] = useState("password123");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [redirectNotice, setRedirectNotice] = useState<string | null>(null);

  useEffect(() => {
    const needsLogin = searchParams.get("login") === "1";
    const forbidden = searchParams.get("forbidden") === "1";
    const nextPath = searchParams.get("next");
    if (needsLogin) {
      setRedirectNotice(
        `Please sign in (or click a matching 1-click demo role below) to open ${nextPath || "that dashboard"}.`
      );
      setLoginModalOpen(true);
    } else if (forbidden) {
      setRedirectNotice(
        `Your current role cannot access ${nextPath || "that page"}. Pick the matching role below to switch.`
      );
      setLoginModalOpen(true);
    }
  }, [searchParams]);

  async function doLogin(targetPhone: string, targetPassword: string) {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: targetPhone, password: targetPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Sign in failed");
        return;
      }

      const u = data.user;
      if (u.platformRole === "SUPER_ADMIN") {
        router.push("/super-admin/dashboard");
        return;
      }
      if (u.platformRole === "PLATFORM_ADMIN") {
        router.push("/admin/dashboard");
        return;
      }
      const roles: string[] = u.storeRoles || [];
      if (roles.includes("OWNER")) return router.push("/owner/dashboard");
      if (roles.includes("MANAGER")) return router.push("/manager/dashboard");
      if (roles.includes("CASHIER")) return router.push("/cashier/billing");
      if (roles.includes("PICKER")) return router.push("/picker/queue");
      if (roles.includes("RIDER")) return router.push("/rider/deliveries");
      router.push("/customer/orders");
    } catch {
      setError("Could not connect to server / MySQL database.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Minimalist Sticky Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200/80">
        <div className="max-w-6xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white font-bold flex items-center justify-center text-sm">
                T
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900">Tavira</span>
            </Link>

            <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
              <a href="#who-we-are" className="hover:text-slate-900 transition">
                Who We Are
              </a>
              <a href="#what-we-offer" className="hover:text-slate-900 transition">
                What We Offer
              </a>
              <a href="#grow-sales" className="hover:text-slate-900 transition">
                Grow Sales
              </a>
              <a href="#pricing" className="hover:text-slate-900 transition">
                Pricing
              </a>
              <Link href="/customer/orders" className="hover:text-slate-900 transition">
                Track Order
              </Link>
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => setLoginModalOpen(true)}
              className="px-3.5 py-2 text-sm font-medium text-slate-700 hover:text-slate-900"
            >
              Log In
            </button>
            <a
              href="#live-demo"
              className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition"
            >
              Try Live Demo
            </a>
          </div>
        </div>
      </header>

      {/* Hero Section (Clean Editorial + Split Product Showcase) */}
      <section className="pt-14 pb-20 px-5 border-b border-slate-100">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-6">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200">
              Built for Indian Kirana Stores &amp; Supermarkets • INR ₹ &amp; GST Ready
            </span>

            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
              One grocery platform.{" "}
              <span className="text-emerald-600">Tap, bill, pack, and deliver.</span>
            </h1>

            <p className="text-lg text-slate-600 leading-relaxed">
              Give every customer a branded NFC fridge magnet and QR code that opens your store in
              one tap—while your counter POS, ERP stock, supplier POs, Khata ledger, and delivery
              riders run from one unified system.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/t/FRSH-MAG-01"
                className="px-6 py-3.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700 transition inline-flex items-center gap-2"
              >
                <SmartphoneNfc className="w-4 h-4" /> Test Customer NFC Tap
              </Link>
              <button
                onClick={() => setLoginModalOpen(true)}
                className="px-6 py-3.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition inline-flex items-center gap-2"
              >
                Explore 8 Role Dashboards <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap gap-6 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Zero app download for buyers
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 0% aggregator commission
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" /> Real-time MySQL stock sync
              </span>
            </div>
          </div>

          {/* Clean Visual Product Mockup Card */}
          <div className="lg:col-span-6">
            <div className="bg-slate-50 border border-slate-200 rounded-3xl p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                <div>
                  <div className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                    Connected Store Flow
                  </div>
                  <div className="text-sm font-bold text-slate-900">
                    Every sale updates the same live stock
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-white border border-slate-200 font-mono text-slate-700">
                  1 DB • 8 Roles
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                    <SmartphoneNfc className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">1. Customer Taps NFC/QR</div>
                  <p className="text-xs text-slate-500">
                    Fridge magnet or shelf QR opens your catalog instantly. Shopper adds to cart
                    &amp; pays UPI or COD.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <ShoppingCart className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">2. POS &amp; ERP Sync</div>
                  <p className="text-xs text-slate-500">
                    Walk-in cashier bills with barcode &amp; GST while online orders reserve stock
                    automatically.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
                    <ClipboardList className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">3. Picker Packs Order</div>
                  <p className="text-xs text-slate-500">
                    Staff picks items by aisle, handles missing-item substitutes, and marks bags
                    ready.
                  </p>
                </div>

                <div className="bg-white border border-slate-200 rounded-2xl p-4 space-y-1.5">
                  <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center">
                    <Truck className="w-4 h-4" />
                  </div>
                  <div className="text-sm font-bold text-slate-900">4. Rider Delivers with OTP</div>
                  <p className="text-xs text-slate-500">
                    Rider verifies the 4-digit customer OTP at the door and settles COD cash with
                    the store.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Who We Are */}
      <section id="who-we-are" className="py-20 px-5 bg-slate-50 border-b border-slate-100">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 items-start">
          <div className="md:col-span-5">
            <div className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
              Who We Are
            </div>
            <h2 className="text-3xl font-bold text-slate-900 leading-snug">
              Technology built to keep local grocery owners independent.
            </h2>
          </div>
          <div className="md:col-span-7 space-y-4 text-base text-slate-600 leading-relaxed">
            <p>
              Local kiranas and supermarkets already have customer trust and fast neighborhood
              delivery—but they lose repeat online orders to high-commission apps and lose hours
              managing separate POS billing, stock registers, and udhar notebooks.
            </p>
            <p>
              <strong>Tavira</strong> gives every grocery owner their own complete digital retail
              operating system. Whether it is a single-person corner shop or a multi-branch
              supermarket chain, one clean platform connects your counter, warehouse, staff, and
              neighborhood homes.
            </p>
          </div>
        </div>
      </section>

      {/* Section 2: What We Offer & Provide Inside */}
      <section id="what-we-offer" className="py-20 px-5 border-b border-slate-100">
        <div className="max-w-6xl mx-auto space-y-14">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
              What We Offer Inside One Platform
            </div>
            <h2 className="text-3xl font-bold text-slate-900">
              Everything required to run a modern grocery business.
            </h2>
            <p className="text-slate-600 mt-2">
              Clean, easy-to-understand tools designed for busy shopkeepers, cashiers, pickers,
              and riders.
            </p>
          </div>

          {/* Alternating Clean Blocks */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
              <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <SmartphoneNfc className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">NFC Cards &amp; QR Storefronts</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Issue NFC fridge magnets, counter standees, and aisle QR tags. Customers tap once
                to browse live prices and reorder groceries in seconds.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Fast Barcode POS &amp; Khata</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                High-speed counter billing with barcode scan, loose weight support, GST slabs,
                UPI/Cash/Card payments, and built-in customer credit (Khata).
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <Boxes className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Full ERP, PO &amp; Expiry Control</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Manage wholesale suppliers, raise Purchase Orders, receive stock via GRN, track
                batch &amp; near-expiry dates, and view low-stock alerts.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Picker &amp; Delivery OTP Flow</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Dedicated screens for store pickers to pack bags and for delivery riders to verify
                4-digit customer OTPs and settle collected COD cash.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">8 Role-Separated Dashboards</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Clean permissions for Super Admin, Platform Admin, Store Owners, Managers,
                Cashiers, Pickers, Riders, and Customers.
              </p>
            </div>

            <div className="border border-slate-200 rounded-2xl p-6 space-y-3 bg-white">
              <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <h3 className="text-lg font-bold text-slate-900">Multi-Owner SaaS Engine</h3>
              <p className="text-sm text-slate-600 leading-relaxed">
                Run your own platform with one Super Admin, onboarding Admins, shared master
                barcode catalog, and isolated workspaces for every grocery owner.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Section 3: How We Help Increase Sales & Customers */}
      <section id="grow-sales" className="py-20 px-5 bg-slate-50 border-b border-slate-100">
        <div className="max-w-6xl mx-auto space-y-12">
          <div className="max-w-2xl">
            <div className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
              How We Increase Your Sales &amp; Customers
            </div>
            <h2 className="text-3xl font-bold text-slate-900">
              Turn every walk-in buyer into a permanent home-delivery customer.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Repeat className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  1. Stay on Your Customer&apos;s Fridge 24/7
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Hand a ₹25 branded NFC/QR magnet to regular customers. The moment milk, atta, or
                  oil finishes at home, one tap on their phone opens your store—not a competitor.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <TrendingUp className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  2. Keep 100% of Your Profit Margins
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Stop paying 20%–30% commissions per order to aggregator marketplaces. Receive
                  direct UPI or cash payments from customers you already own.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <QrCode className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  3. Faster Checkout = More Daily Orders
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Customers don&apos;t have to download an app or remember passwords. Instant
                  browser ordering lifts cart conversion and encourages larger weekly baskets.
                </p>
              </div>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 flex gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  4. Never Lose a Sale to Stock-Outs or Expiry
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  Automatic low-stock alerts and expiry tracking ensure fast-moving staples are
                  always on the shelf and near-expiry goods are cleared before losing money.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 4: Interactive Live Demo & Role Launcher */}
      <section id="live-demo" className="py-20 px-5 border-b border-slate-100">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-5">
            <div>
              <h2 className="text-xl font-bold text-slate-900">
                Try Any Role Dashboard (1-Click Demo)
              </h2>
              <p className="text-sm text-slate-600 mt-1">
                Click any role below to sign in and test the live MySQL-backed workspace (password:{" "}
                <code className="font-mono text-xs bg-white px-1.5 py-0.5 rounded border border-slate-200">
                  password123
                </code>
                ).
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.phone}
                  onClick={() => doLogin(acc.phone, "password123")}
                  disabled={loading}
                  className="bg-white text-left border border-slate-200 rounded-xl p-3.5 hover:border-emerald-600 transition flex items-center justify-between gap-2"
                >
                  <div>
                    <div className="text-sm font-semibold text-slate-900">{acc.label}</div>
                    <div className="text-xs text-slate-500">
                      {acc.sub} • {acc.phone}
                    </div>
                  </div>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {acc.badge}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-3xl p-6 space-y-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Live NFC &amp; QR Simulator</h2>
              <p className="text-sm text-slate-600 mt-1">
                Test the customer tap/scan experience across multiple store owners:
              </p>
            </div>

            <div className="space-y-2.5">
              <Link
                href="/t/FRSH-MAG-01"
                className="bg-white flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 transition"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    FreshMart Fridge Magnet
                  </div>
                  <div className="text-xs text-slate-500">/t/FRSH-MAG-01 • Full Catalog</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>

              <Link
                href="/t/FRSH-DAIRY-02"
                className="bg-white flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 transition"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    FreshMart Dairy Shelf QR
                  </div>
                  <div className="text-xs text-slate-500">/t/FRSH-DAIRY-02 • Dairy Filter</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>

              <Link
                href="/t/DLY-CTR-01"
                className="bg-white flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 transition"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    DailyNeeds Counter Standee
                  </div>
                  <div className="text-xs text-slate-500">/t/DLY-CTR-01 • Second Store Owner</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>

              <Link
                href="/customer/orders"
                className="bg-white flex items-center justify-between p-3.5 rounded-xl border border-slate-200 hover:border-emerald-600 transition"
              >
                <div>
                  <div className="text-sm font-semibold text-slate-900">
                    Track Customer Order &amp; OTP
                  </div>
                  <div className="text-xs text-slate-500">Demo Phone: 9800000001</div>
                </div>
                <ArrowRight className="w-4 h-4 text-slate-400" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Section 5: Simple Transparent INR Pricing */}
      <section id="pricing" className="py-20 px-5 bg-slate-50">
        <div className="max-w-5xl mx-auto space-y-10">
          <div className="text-center max-w-xl mx-auto">
            <div className="text-xs font-bold uppercase tracking-widest text-emerald-700 mb-2">
              Simple SaaS Pricing
            </div>
            <h2 className="text-3xl font-bold text-slate-900">
              Start small, grow to multi-branch ERP.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="font-bold text-slate-900">Starter Store</div>
              <div className="text-3xl font-bold text-slate-900">
                ₹999<span className="text-sm font-normal text-slate-500"> / month</span>
              </div>
              <p className="text-xs text-slate-600">
                NFC/QR storefront + in-store POS billing for single neighborhood shops.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li>• 1 Store Branch &amp; up to 5 Staff</li>
                <li>• Barcode POS + Khata Ledger</li>
                <li>• NFC &amp; QR Storefront Link</li>
              </ul>
            </div>

            <div className="bg-white border-2 border-emerald-600 rounded-2xl p-6 space-y-4 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Growth ERP + Delivery</span>
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700">
                  Popular
                </span>
              </div>
              <div className="text-3xl font-bold text-slate-900">
                ₹2,499<span className="text-sm font-normal text-slate-500"> / month</span>
              </div>
              <p className="text-xs text-slate-600">
                Full POS, ERP inventory, supplier POs, picker checklist &amp; rider OTP app.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li>• Up to 3 Branches &amp; 25 Staff</li>
                <li>• Suppliers, POs, GRN &amp; Expiry Alerts</li>
                <li>• Picker &amp; Delivery Rider OTP Flow</li>
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
              <div className="font-bold text-slate-900">Supermarket Enterprise</div>
              <div className="text-3xl font-bold text-slate-900">
                ₹5,999<span className="text-sm font-normal text-slate-500"> / month</span>
              </div>
              <p className="text-xs text-slate-600">
                Multi-branch supermarkets, warehouse sync, GST exports &amp; priority onboarding.
              </p>
              <ul className="space-y-2 text-xs text-slate-700 pt-2 border-t border-slate-100">
                <li>• Up to 20 Branches &amp; 100 Staff</li>
                <li>• Central Catalog &amp; Margin Reports</li>
                <li>• Custom NFC Hardware Batches</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Clean Footer */}
      <footer className="bg-white border-t border-slate-200 py-10 px-5">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span className="w-6 h-6 rounded-md bg-emerald-600 text-white font-bold flex items-center justify-center">
              T
            </span>
            <span className="font-semibold text-slate-900">Tavira Grocery SaaS</span>
            <span>• Built for Indian Grocery Owners (INR ₹)</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#who-we-are" className="hover:text-slate-900">
              Who We Are
            </a>
            <a href="#what-we-offer" className="hover:text-slate-900">
              Features
            </a>
            <Link href="/customer/orders" className="hover:text-slate-900">
              Track Order
            </Link>
            <button onClick={() => setLoginModalOpen(true)} className="hover:text-slate-900">
              Staff Login
            </button>
          </div>
        </div>
      </footer>

      {/* Clean Login Modal */}
      {loginModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white max-w-lg w-full rounded-2xl p-6 shadow-xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2 font-bold text-slate-900">
                <LogIn className="w-5 h-5 text-emerald-600" /> Sign In to Tavira
              </div>
              <button
                onClick={() => setLoginModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {redirectNotice && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                {redirectNotice}
              </div>
            )}

            {error && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                {error}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                doLogin(phone, password);
              }}
              className="space-y-3"
            >
              <input
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Mobile Number"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
              <input
                required
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
              >
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </form>

            <div className="pt-3 border-t border-slate-100">
              <div className="text-xs font-semibold text-slate-500 mb-2">
                Or quick-login as any demo role:
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.phone}
                    onClick={() => doLogin(acc.phone, "password123")}
                    className="text-left border border-slate-200 rounded-xl px-3 py-2 hover:border-emerald-600 text-xs"
                  >
                    <div className="font-semibold text-slate-900">{acc.label}</div>
                    <div className="text-slate-500">{acc.phone}</div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
