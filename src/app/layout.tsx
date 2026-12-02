import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tavira Grocery Platform — NFC/QR, POS, ERP & Delivery",
  description:
    "Multi-owner grocery SaaS platform with NFC/QR instant ordering, unified POS billing, MySQL ERP inventory, and rider delivery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">{children}</body>
    </html>
  );
}
