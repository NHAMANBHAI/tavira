"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { formatInr } from "@/lib/format";
import { QrPreview } from "@/components/shared/QrPreview";

export interface PlatformData {
  metrics: {
    totalOwners: number;
    activeOwners: number;
    totalStores: number;
    totalNfcTags: number;
    totalScans: number;
    totalGmvInr: number;
    mrrInr: number;
  };
  owners: Array<{
    id: string;
    businessName: string;
    ownerPhone: string;
    status: "ACTIVE" | "SUSPENDED" | "PENDING";
    plan: { id: string; name: string; monthlyInr: number };
    stores: Array<{ id: string; name: string; slug: string; city: string }>;
    _count: { orders: number };
  }>;
  plans: Array<{
    id: string;
    name: string;
    monthlyInr: number;
    maxBranches: number;
    maxStaff: number;
    description: string;
  }>;
  tags: Array<{
    id: string;
    code: string;
    tagType: string;
    label: string;
    scanCount: number;
    store: { name: string } | null;
  }>;
  masterProducts: Array<{
    id: string;
    barcode: string;
    name: string;
    brand: string;
    category: string;
    unit: string;
    gstRate: number;
    mrpInr: number;
  }>;
  platformAdmins: Array<{
    id: string;
    name: string;
    phone: string;
    email: string | null;
    platformRole: "SUPER_ADMIN" | "PLATFORM_ADMIN";
  }>;
}

export function usePlatformData(apiBase: "/api/admin" | "/api/super-admin") {
  const [data, setData] = useState<PlatformData | null>(null);
  const load = useCallback(async () => {
    const res = await fetch(apiBase);
    if (res.ok) setData(await res.json());
  }, [apiBase]);

  useEffect(() => {
    load();
  }, [load]);

  return { data, reload: load };
}

export function PlatformDashboardView({ apiBase }: { apiBase: "/api/admin" | "/api/super-admin" }) {
  const { data } = usePlatformData(apiBase);
  if (!data) return <div className="text-sm text-slate-500">Loading platform overview...</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">
        {apiBase === "/api/super-admin" ? "Super Admin Overview" : "Platform Operations Overview"}
      </h1>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Active Grocery Owners</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {data.metrics.activeOwners} / {data.metrics.totalOwners}
          </div>
          <div className="text-xs text-slate-500 mt-1">{data.metrics.totalStores} store branches</div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Monthly SaaS Revenue</div>
          <div className="text-2xl font-bold text-emerald-600 mt-1">
            {formatInr(data.metrics.mrrInr)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">Total Platform GMV</div>
          <div className="text-2xl font-bold text-slate-900 mt-1">
            {formatInr(data.metrics.totalGmvInr)}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <div className="text-xs text-slate-500">NFC & QR Tags</div>
          <div className="text-2xl font-bold text-blue-600 mt-1">{data.metrics.totalNfcTags}</div>
          <div className="text-xs text-slate-500 mt-1">{data.metrics.totalScans} total taps/scans</div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-5">
        <h2 className="font-bold text-slate-900 mb-3">Onboarded Grocery Owners</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.owners.map((o) => (
            <div key={o.id} className="border border-slate-200 rounded-xl p-4 space-y-2">
              <div className="flex justify-between">
                <span className="font-bold text-slate-900">{o.businessName}</span>
                <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-semibold">
                  {o.status}
                </span>
              </div>
              <div className="text-xs text-slate-500">
                Plan: {o.plan.name} ({formatInr(o.plan.monthlyInr)}/mo) • Orders: {o._count.orders}
              </div>
              <div className="flex flex-wrap gap-2">
                {o.stores.map((s) => (
                  <Link
                    key={s.id}
                    href={`/customer/store/${s.slug}`}
                    target="_blank"
                    className="text-xs px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200"
                  >
                    {s.name} Storefront ↗
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PlatformOwnersView({
  apiBase,
  allowSuspend,
}: {
  apiBase: "/api/admin" | "/api/super-admin";
  allowSuspend: boolean;
}) {
  const { data, reload } = usePlatformData(apiBase);
  const [form, setForm] = useState({
    businessName: "",
    ownerName: "",
    ownerPhone: "",
    planId: "",
    storeName: "",
    city: "Bengaluru",
    address: "",
    pincode: "560001",
  });

  useEffect(() => {
    if (data?.plans.length && !form.planId) {
      setForm((p) => ({ ...p, planId: data.plans[0].id }));
    }
  }, [data, form.planId]);

  if (!data) return <div className="text-sm text-slate-500">Loading owners...</div>;

  async function createOwner(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(apiBase, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "CREATE_OWNER", ...form }),
    });
    if (res.ok) {
      setForm({
        businessName: "",
        ownerName: "",
        ownerPhone: "",
        planId: data?.plans[0]?.id || "",
        storeName: "",
        city: "Bengaluru",
        address: "",
        pincode: "560001",
      });
      reload();
    }
  }

  async function toggleStatus(ownerId: string, current: string) {
    await fetch(apiBase, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "TOGGLE_OWNER_STATUS",
        ownerId,
        status: current === "ACTIVE" ? "SUSPENDED" : "ACTIVE",
      }),
    });
    reload();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Store Owners (Multi-Tenant)</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={createOwner}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
        >
          <h2 className="font-bold text-slate-900">Onboard New Store Owner</h2>
          <input
            required
            placeholder="Business Name"
            value={form.businessName}
            onChange={(e) => setForm({ ...form, businessName: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <input
              required
              placeholder="Owner Name"
              value={form.ownerName}
              onChange={(e) => setForm({ ...form, ownerName: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Owner Phone"
              value={form.ownerPhone}
              onChange={(e) => setForm({ ...form, ownerPhone: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <select
            value={form.planId}
            onChange={(e) => setForm({ ...form, planId: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
          >
            {data.plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {formatInr(p.monthlyInr)}/mo
              </option>
            ))}
          </select>
          <input
            required
            placeholder="First Store Name"
            value={form.storeName}
            onChange={(e) => setForm({ ...form, storeName: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
          <div className="grid grid-cols-2 gap-2 text-sm">
            <input
              required
              placeholder="City"
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
            <input
              required
              placeholder="Pincode"
              value={form.pincode}
              onChange={(e) => setForm({ ...form, pincode: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <input
            required
            placeholder="Store Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
          <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
            Create Owner & Store
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-slate-900">All Store Owners</h2>
          {data.owners.map((o) => (
            <div
              key={o.id}
              className="border border-slate-200 rounded-xl p-4 flex items-center justify-between text-sm"
            >
              <div>
                <div className="font-bold text-slate-900">{o.businessName}</div>
                <div className="text-xs text-slate-500">
                  {o.ownerPhone} • {o.plan.name} • {o.stores.length} branch(es)
                </div>
              </div>
              {allowSuspend ? (
                <button
                  onClick={() => toggleStatus(o.id, o.status)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                    o.status === "ACTIVE"
                      ? "bg-amber-50 text-amber-800 border border-amber-200"
                      : "bg-emerald-600 text-white"
                  }`}
                >
                  {o.status === "ACTIVE" ? "Suspend" : "Activate"}
                </button>
              ) : (
                <span className="text-xs px-2.5 py-1 rounded bg-emerald-50 text-emerald-700 font-semibold">
                  {o.status}
                </span>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PlatformNfcTagsView({ apiBase }: { apiBase: "/api/admin" | "/api/super-admin" }) {
  const { data, reload } = usePlatformData(apiBase);
  const [form, setForm] = useState({ code: "", label: "", tagType: "FRIDGE_MAGNET", storeId: "" });
  const [assignMap, setAssignMap] = useState<Record<string, string>>({});

  if (!data) return <div className="text-sm text-slate-500">Loading NFC tags...</div>;
  const stores = data.owners.flatMap((o) => o.stores);

  async function createTag(e: React.FormEvent) {
    e.preventDefault();
    await fetch(apiBase, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "CREATE_NFC_TAG", ...form, storeId: form.storeId || null }),
    });
    setForm({ code: "", label: "", tagType: "FRIDGE_MAGNET", storeId: "" });
    reload();
  }

  async function assignTag(tagId: string) {
    const storeId = assignMap[tagId];
    if (!storeId) return;
    await fetch(apiBase, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "ASSIGN_NFC_TAG", tagId, storeId }),
    });
    reload();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">NFC & QR Tag Manager</h1>
      <form
        onSubmit={createTag}
        className="bg-white border border-slate-200 rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-5 gap-3 items-end"
      >
        <input
          required
          placeholder="Tag Code (TAG-01)"
          value={form.code}
          onChange={(e) => setForm({ ...form, code: e.target.value })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
        />
        <input
          required
          placeholder="Label"
          value={form.label}
          onChange={(e) => setForm({ ...form, label: e.target.value })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-xl"
        />
        <select
          value={form.tagType}
          onChange={(e) => setForm({ ...form, tagType: e.target.value })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
        >
          <option value="FRIDGE_MAGNET">Fridge Magnet</option>
          <option value="SHELF">Shelf Tag</option>
          <option value="COUNTER">Counter Standee</option>
          <option value="STORE_FRONT">Storefront</option>
        </select>
        <select
          value={form.storeId}
          onChange={(e) => setForm({ ...form, storeId: e.target.value })}
          className="px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
        >
          <option value="">Unassigned Blank</option>
          {stores.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <button className="py-2 px-4 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
          Create Tag
        </button>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {data.tags.map((t) => (
          <div key={t.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3 text-center">
            <div className="flex justify-between text-xs">
              <span className="font-mono font-bold">{t.code}</span>
              <span className="text-slate-500">{t.scanCount} scans</span>
            </div>
            <div className="font-semibold text-sm">{t.label}</div>
            <QrPreview path={`/t/${t.code}`} alt={t.code} />
            {t.store ? (
              <div className="text-xs bg-emerald-50 text-emerald-700 py-1.5 rounded-lg">
                Linked: <strong>{t.store.name}</strong>
              </div>
            ) : (
              <div className="flex gap-2">
                <select
                  value={assignMap[t.id] || ""}
                  onChange={(e) => setAssignMap((p) => ({ ...p, [t.id]: e.target.value }))}
                  className="flex-1 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                >
                  <option value="">Assign store...</option>
                  {stores.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => assignTag(t.id)}
                  className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                >
                  Link
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PlatformMasterCatalogView({
  apiBase,
}: {
  apiBase: "/api/admin" | "/api/super-admin";
}) {
  const { data, reload } = usePlatformData(apiBase);
  const [form, setForm] = useState({
    barcode: "",
    name: "",
    brand: "",
    category: "Staples & Grains",
    unit: "1 kg",
    gstRate: "5",
    mrpInr: "",
  });

  if (!data) return <div className="text-sm text-slate-500">Loading catalog...</div>;

  async function addMaster(e: React.FormEvent) {
    e.preventDefault();
    await fetch(apiBase, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        type: "CREATE_MASTER_PRODUCT",
        barcode: form.barcode,
        name: form.name,
        brand: form.brand,
        category: form.category,
        unit: form.unit,
        gstRate: Number(form.gstRate),
        mrpInr: Number(form.mrpInr),
      }),
    });
    setForm({
      barcode: "",
      name: "",
      brand: "",
      category: "Staples & Grains",
      unit: "1 kg",
      gstRate: "5",
      mrpInr: "",
    });
    reload();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Global Master Barcode Catalog</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form
          onSubmit={addMaster}
          className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5 text-sm"
        >
          <h2 className="font-bold text-slate-900">Add Global SKU</h2>
          <input
            required
            placeholder="Barcode"
            value={form.barcode}
            onChange={(e) => setForm({ ...form, barcode: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            required
            placeholder="Product Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <input
            required
            placeholder="Brand"
            value={form.brand}
            onChange={(e) => setForm({ ...form, brand: e.target.value })}
            className="w-full px-3 py-2 border border-slate-300 rounded-xl"
          />
          <div className="grid grid-cols-2 gap-2">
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
              placeholder="GST %"
              value={form.gstRate}
              onChange={(e) => setForm({ ...form, gstRate: e.target.value })}
              className="px-3 py-2 border border-slate-300 rounded-xl"
            />
          </div>
          <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white font-semibold">
            Save Global Product
          </button>
        </form>

        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-5 divide-y divide-slate-100 text-sm">
          {data.masterProducts.map((m) => (
            <div key={m.id} className="py-2.5 flex justify-between">
              <div>
                <div className="font-semibold text-slate-900">{m.name}</div>
                <div className="text-xs text-slate-500">
                  {m.brand} • {m.category} • {m.unit} • {m.barcode}
                </div>
              </div>
              <div className="text-right">
                <div className="font-bold">{formatInr(m.mrpInr)}</div>
                <div className="text-xs text-slate-500">GST {m.gstRate}%</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
