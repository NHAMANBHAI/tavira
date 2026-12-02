import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import { LayoutDashboard, Store, SmartphoneNfc, Package } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");
  if (user.platformRole !== "SUPER_ADMIN" && user.platformRole !== "PLATFORM_ADMIN") {
    redirect("/");
  }

  return (
    <RoleSidebarLayout
      title="Tavira Platform"
      subtitle="Operations & Onboarding"
      roleBadge="PLATFORM ADMIN"
      userName={user.name}
      navItems={[
        { href: "/admin/dashboard", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
        { href: "/admin/owners", label: "Store Owners", icon: <Store className="w-4 h-4" /> },
        { href: "/admin/nfc-tags", label: "NFC & QR Tags", icon: <SmartphoneNfc className="w-4 h-4" /> },
        { href: "/admin/master-catalog", label: "Master Catalog", icon: <Package className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
