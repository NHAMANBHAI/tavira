import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import {
  LayoutDashboard,
  ShoppingCart,
  ClipboardList,
  Package,
  Boxes,
  SmartphoneNfc,
  Users,
  BarChart3,
} from "lucide-react";

export const dynamic = "force-dynamic";

export default async function OwnerLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");

  const firstStore = user.memberships[0]?.store;

  return (
    <RoleSidebarLayout
      title={firstStore?.name || "Owner Workspace"}
      subtitle={user.memberships[0]?.owner.businessName || "Grocery Business"}
      roleBadge="STORE OWNER"
      userName={user.name}
      footerLink={
        firstStore
          ? { href: `/customer/store/${firstStore.slug}`, label: "Open Customer Storefront ↗" }
          : undefined
      }
      navItems={[
        { href: "/owner/dashboard", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
        { href: "/owner/pos", label: "POS Terminal", icon: <ShoppingCart className="w-4 h-4" /> },
        { href: "/owner/orders", label: "Live Orders", icon: <ClipboardList className="w-4 h-4" /> },
        { href: "/owner/products", label: "Products & Pricing", icon: <Package className="w-4 h-4" /> },
        { href: "/owner/erp", label: "ERP & Purchase Orders", icon: <Boxes className="w-4 h-4" /> },
        { href: "/owner/nfc-qr", label: "NFC & QR Center", icon: <SmartphoneNfc className="w-4 h-4" /> },
        { href: "/owner/staff", label: "Staff & Branches", icon: <Users className="w-4 h-4" /> },
        { href: "/owner/reports", label: "GST & Reports", icon: <BarChart3 className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
