"use client";

import { useCallback, useEffect, useState } from "react";

export default function OwnerStaffPage() {
  const [staff, setStaff] = useState<Array<{ membershipId: string; name: string; phone: string; role: string }>>([]);
  const [branches, setBranches] = useState<Array<{ id: string; name: string; city: string; slug: string }>>([]);
  const [form, setForm] = useState({ name: "", phone: "", role: "CASHIER" });

  const load = useCallback(async () => {
    const res = await fetch("/api/owner");
    if (res.ok) {
      const d = await res.json();
      setStaff(d.staff || []);
      setBranches(d.branches || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    await fetch("/api/owner", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ type: "ADD_STAFF", ...form }),
    });
    setForm({ name: "", phone: "", role: "CASHIER" });
    load();
  }

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-bold text-slate-900">Staff & Branches</h1>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <form onSubmit={addStaff} className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <h2 className="font-bold text-slate-900">Add Staff Member</h2>
          <input
            required
            placeholder="Full Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
          <input
            required
            placeholder="Phone Number"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value })}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl bg-white"
          >
            <option value="MANAGER">Manager</option>
            <option value="CASHIER">POS Cashier</option>
            <option value="PICKER">Order Picker</option>
            <option value="RIDER">Delivery Rider</option>
          </select>
          <button className="w-full py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold">
            Add Staff (pwd: password123)
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
          <h2 className="font-bold text-slate-900">Team Members</h2>
          <div className="divide-y divide-slate-100 text-sm">
            {staff.map((s) => (
              <div key={s.membershipId} className="py-2 flex justify-between">
                <div>
                  <div className="font-semibold">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.phone}</div>
                </div>
                <span className="text-xs px-2.5 py-1 rounded-full bg-slate-100 font-semibold">
                  {s.role}
                </span>
              </div>
            ))}
          </div>

          <h2 className="font-bold text-slate-900 pt-3 border-t border-slate-100">Store Branches</h2>
          <div className="space-y-2 text-sm">
            {branches.map((b) => (
              <div key={b.id} className="p-3 rounded-xl bg-slate-50 flex justify-between">
                <span className="font-semibold">{b.name}</span>
                <span className="text-xs text-slate-500">{b.city}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
