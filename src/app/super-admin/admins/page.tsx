"use client";

import { useState } from "react";
import { usePlatformData } from "@/components/platform/PlatformViews";
import { formatInr } from "@/lib/format";

export default function SuperAdminAdminsPage() {
  const { data, reload } = usePlatformData("/api/super-admin");
  const [form, setForm] = useState({ name: "", phone: "", email: "" });

  if (!data) return <div className="text-sm text-slate-500">Loading admins & plans...</div>;

  async function addAdmin(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/super-admin", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "CREATE_PLATFORM_ADMIN", ...form }),
    });
    if (res.ok) {
      setForm({ name: "", phone: "", email: "" });
      reload();
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Platform Admins & SaaS Plans</h1>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-slate-900">SaaS Plans (INR)</h2>
          {data.plans.map((p) => (
            <div key={p.id} className="border border-slate-200 rounded-xl p-4">
              <div className="flex justify-between font-bold">
                <span>{p.name}</span>
                <span className="text-emerald-700">{formatInr(p.monthlyInr)} / month</span>
              </div>
              <p className="text-xs text-slate-600 mt-1">{p.description}</p>
              <div className="text-xs text-slate-500 mt-1.5">
                {p.maxBranches} branches • {p.maxStaff} staff
              </div>
            </div>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-slate-900">Root & Platform Admins</h2>
          <div className="divide-y divide-slate-100 text-sm">
            {data.platformAdmins.map((a) => (
              <div key={a.id} className="py-2 flex justify-between">
                <div>
                  <div className="font-semibold">{a.name}</div>
                  <div className="text-xs text-slate-500">
                    {a.phone} {a.email ? `• ${a.email}` : ""}
                  </div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 font-semibold">
                  {a.platformRole}
                </span>
              </div>
            ))}
          </div>

          <form onSubmit={addAdmin} className="pt-3 border-t border-slate-200 space-y-2.5">
            <h3 className="text-sm font-bold text-slate-800">Add Platform Admin</h3>
            <input
              required
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
            />
            <div className="grid grid-cols-2 gap-2 text-sm">
              <input
                required
                placeholder="Phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
              <input
                type="email"
                placeholder="Email (optional)"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                className="px-3 py-2 border border-slate-300 rounded-xl"
              />
            </div>
            <button className="w-full py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold">
              Create Platform Admin (pwd: password123)
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
