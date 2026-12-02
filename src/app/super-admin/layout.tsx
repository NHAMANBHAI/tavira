import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import { LayoutDashboard, Store, SmartphoneNfc, Package, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function SuperAdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.platformRole !== "SUPER_ADMIN") redirect("/");

  return (
    <RoleSidebarLayout
      title="Tavira SaaS Root"
      subtitle="Full Platform Control"
      roleBadge="SUPER ADMIN"
      userName={user.name}
      footerLink={{ href: "/admin/dashboard", label: "View Platform Admin Portal" }}
      navItems={[
        { href: "/super-admin/dashboard", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
        { href: "/super-admin/owners", label: "Store Owners", icon: <Store className="w-4 h-4" /> },
        { href: "/super-admin/nfc-tags", label: "NFC & QR Tags", icon: <SmartphoneNfc className="w-4 h-4" /> },
        { href: "/super-admin/master-catalog", label: "Master Catalog", icon: <Package className="w-4 h-4" /> },
        { href: "/super-admin/admins", label: "Admins & Plans", icon: <ShieldCheck className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
