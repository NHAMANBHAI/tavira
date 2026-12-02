import { PlatformOwnersView } from "@/components/platform/PlatformViews";

export default function AdminOwnersPage() {
  return <PlatformOwnersView apiBase="/api/admin" allowSuspend={false} />;
}
