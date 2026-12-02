"use client";

import { useCallback, useEffect, useState } from "react";
import { formatInr } from "@/lib/format";

interface RiderTrip {
  id: string;
  orderNumber: string;
  status: string;
  customerName: string;
  customerPhone: string;
  deliveryAddress: string | null;
  paymentMethod: string;
  paymentStatus: string;
  totalInr: number;
  deliveryOtp: string | null;
}

export default function RiderDeliveriesPage() {
  const [trips, setTrips] = useState<RiderTrip[]>([]);
  const [otpInputs, setOtpInputs] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/rider");
    if (res.ok) {
      const json = await res.json();
      setTrips(json.trips || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function act(orderId: string, action: "ASSIGN_RIDER" | "MARK_DELIVERED", deliveryOtp?: string) {
    const res = await fetch("/api/rider", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderId, action, deliveryOtp }),
    });
    const json = await res.json();
    if (!res.ok) {
      setToast(json.error || "Action failed");
      return;
    }
    setToast(action === "MARK_DELIVERED" ? "Delivered & stock finalized!" : "Trip started!");
    load();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-900">Delivery Trips</h1>
        {toast && (
          <span className="text-xs px-3 py-1.5 rounded-lg bg-slate-900 text-white">{toast}</span>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {trips.map((o) => (
          <div key={o.id} className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-mono font-bold text-slate-900">{o.orderNumber}</div>
                <div className="text-sm font-semibold text-slate-800 mt-0.5">
                  {o.customerName} • {o.customerPhone}
                </div>
                <div className="text-xs text-slate-600 mt-1">{o.deliveryAddress}</div>
              </div>
              <span className="text-xs px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 font-semibold">
                {o.status.replace(/_/g, " ")}
              </span>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-50 flex items-center justify-between text-sm">
              <span>
                {o.paymentMethod === "CASH" && o.paymentStatus === "PENDING"
                  ? "Collect Cash on Delivery:"
                  : "Payment Status:"}
              </span>
              <strong className="text-emerald-700">
                {o.paymentMethod === "CASH" && o.paymentStatus === "PENDING"
                  ? formatInr(o.totalInr)
                  : `${o.paymentMethod} (${o.paymentStatus})`}
              </strong>
            </div>

            {o.status === "PACKED" && (
              <button
                onClick={() => act(o.id, "ASSIGN_RIDER")}
                className="w-full py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
              >
                Pick Up & Start Delivery
              </button>
            )}

            {o.status === "OUT_FOR_DELIVERY" && (
              <div className="flex gap-2">
                <input
                  value={otpInputs[o.id] || ""}
                  onChange={(e) =>
                    setOtpInputs((prev) => ({ ...prev, [o.id]: e.target.value }))
                  }
                  placeholder={`4-digit OTP (demo: ${o.deliveryOtp || "----"})`}
                  className="flex-1 px-3 py-2 text-sm border border-slate-300 rounded-xl"
                />
                <button
                  onClick={() => act(o.id, "MARK_DELIVERED", otpInputs[o.id] || "")}
                  className="px-4 py-2 rounded-xl bg-emerald-600 text-white text-sm font-semibold"
                >
                  Delivered
                </button>
              </div>
            )}
          </div>
        ))}
        {trips.length === 0 && (
          <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
            No packed or active deliveries assigned.
          </div>
        )}
      </div>
    </div>
  );
}
