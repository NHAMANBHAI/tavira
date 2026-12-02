import { PlatformOwnersView } from "@/components/platform/PlatformViews";

export default function SuperAdminOwnersPage() {
  return <PlatformOwnersView apiBase="/api/super-admin" allowSuspend={true} />;
}
