"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { LogOut, Menu, X } from "lucide-react";

export interface RoleNavItem {
  href: string;
  label: string;
  icon: React.ReactNode;
}

export function RoleSidebarLayout({
  title,
  subtitle,
  roleBadge,
  userName,
  navItems,
  footerLink,
  children,
}: {
  title: string;
  subtitle: string;
  roleBadge: string;
  userName: string;
  navItems: RoleNavItem[];
  footerLink?: { href: string; label: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
  }

  const navContent = (
    <div className="flex flex-col justify-between h-full">
      <div>
        <div className="px-5 py-4 border-b border-slate-200">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
              {roleBadge}
            </span>
          </div>
          <div className="text-base font-bold text-slate-900 mt-1.5 truncate">{title}</div>
          <div className="text-xs text-slate-500 truncate">{subtitle}</div>
          <div className="text-xs text-slate-600 mt-1.5">
            User: <strong>{userName}</strong>
          </div>
        </div>

        <nav className="p-3 space-y-1">
          {navItems.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                  active
                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                    : "text-slate-700 hover:bg-slate-100"
                }`}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="p-3 border-t border-slate-200 space-y-2">
        {footerLink && (
          <Link
            href={footerLink.href}
            className="block w-full text-center px-3 py-2 rounded-xl text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
          >
            {footerLink.label}
          </Link>
        )}
        <Link
          href="/"
          className="block w-full text-center px-3 py-2 rounded-xl text-xs font-medium border border-slate-200 text-slate-600 hover:bg-slate-50"
        >
          Switch Role / Home
        </Link>
        <button
          onClick={logout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-red-600 hover:bg-red-50"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className="hidden lg:block w-64 bg-white border-r border-slate-200 sticky top-0 h-screen shrink-0">
        {navContent}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden bg-slate-900/50 flex">
          <div className="w-72 bg-white h-full relative">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
            {navContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 lg:px-6 py-3 flex items-center justify-between sticky top-0 z-20 lg:hidden">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-lg border border-slate-200"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-bold text-sm text-slate-900 truncate">{title}</span>
          <span className="text-xs font-semibold text-emerald-700">{roleBadge}</span>
        </header>

        <main className="p-4 lg:p-6 max-w-7xl w-full mx-auto space-y-6">{children}</main>
      </div>
    </div>
  );
}
