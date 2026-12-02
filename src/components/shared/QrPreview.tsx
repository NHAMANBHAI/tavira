"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrPreview({ path, alt }: { path: string; alt: string }) {
  const [src, setSrc] = useState<string>("");

  useEffect(() => {
    const origin = typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
    QRCode.toDataURL(`${origin}${path}`, { width: 160, margin: 1 }).then(setSrc);
  }, [path]);

  if (!src) {
    return (
      <div className="w-32 h-32 mx-auto rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
        QR...
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      className="w-32 h-32 mx-auto rounded-xl border border-slate-200 p-1 bg-white"
    />
  );
}
