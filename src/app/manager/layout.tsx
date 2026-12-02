import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import { LayoutDashboard, ClipboardList, Boxes, Truck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function ManagerLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");

  return (
    <RoleSidebarLayout
      title={user.memberships[0]?.store?.name || "Store Operations"}
      subtitle={user.memberships[0]?.owner.businessName || "Manager Portal"}
      roleBadge="MANAGER"
      userName={user.name}
      footerLink={{ href: "/cashier/billing", label: "Open POS Billing" }}
      navItems={[
        { href: "/manager/dashboard", label: "Overview", icon: <LayoutDashboard className="w-4 h-4" /> },
        { href: "/manager/orders", label: "Live Orders", icon: <ClipboardList className="w-4 h-4" /> },
        { href: "/manager/inventory", label: "Inventory & GRN", icon: <Boxes className="w-4 h-4" /> },
        { href: "/manager/delivery", label: "Riders & COD", icon: <Truck className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
