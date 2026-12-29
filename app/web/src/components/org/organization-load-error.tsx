"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { NetworkUnavailableScreen } from "@/components/network-status-gate";

export function OrganizationLoadError() {
  const router = useRouter();
  const [isRefreshing, startTransition] = useTransition();

  return (
    <NetworkUnavailableScreen
      isChecking={isRefreshing}
      onRetry={() => startTransition(() => router.refresh())}
      title="Can't load organizations"
    />
  );
}
