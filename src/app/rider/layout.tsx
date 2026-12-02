import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import { Truck, Wallet } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function RiderLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");

  return (
    <RoleSidebarLayout
      title={user.memberships[0]?.store?.name || "Delivery Portal"}
      subtitle={user.memberships[0]?.owner.businessName || "Rider App"}
      roleBadge="RIDER"
      userName={user.name}
      navItems={[
        { href: "/rider/deliveries", label: "Deliveries", icon: <Truck className="w-4 h-4" /> },
        { href: "/rider/cod-wallet", label: "COD Wallet", icon: <Wallet className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
