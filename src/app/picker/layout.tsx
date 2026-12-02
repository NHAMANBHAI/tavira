import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/auth";
import { RoleSidebarLayout } from "@/components/shared/RoleSidebarLayout";
import { ClipboardList, PackageCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function PickerLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/");

  return (
    <RoleSidebarLayout
      title={user.memberships[0]?.store?.name || "Store Packing"}
      subtitle={user.memberships[0]?.owner.businessName || "Picker Portal"}
      roleBadge="PICKER"
      userName={user.name}
      navItems={[
        { href: "/picker/queue", label: "Pick Queue", icon: <ClipboardList className="w-4 h-4" /> },
        { href: "/picker/packed", label: "Packed Ready", icon: <PackageCheck className="w-4 h-4" /> },
      ]}
    >
      {children}
    </RoleSidebarLayout>
  );
}
