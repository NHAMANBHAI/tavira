import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import { ShoppingCart, Receipt, BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CashierLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");

  return (
    <RoleSidebarLayout
      title={user.memberships[0]?.store?.name || "POS Counter"}
      subtitle={user.memberships[0]?.owner.businessName || "Cashier Portal"}
      roleBadge="CASHIER"
      userName={user.name}
      navItems={[
        { href: "/cashier/billing", label: "POS Billing", icon: <ShoppingCart className="w-4 h-4" /> },
        { href: "/cashier/bills", label: "Bills & Pickups", icon: <Receipt className="w-4 h-4" /> },
        { href: "/cashier/khata", label: "Khata Ledger", icon: <BookOpen className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
