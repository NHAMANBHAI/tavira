import { Suspense } from "react";
import { HomeAuthClient } from "@/components/shared/HomeAuthClient";

export default function HomePage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-white" />}>
      <HomeAuthClient />
    </Suspense>
  );
}
