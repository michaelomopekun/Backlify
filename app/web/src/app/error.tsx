"use client";

import { useEffect, useTransition } from "react";
import { NetworkUnavailableScreen } from "@/components/network-status-gate";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [isRetrying, startTransition] = useTransition();

  useEffect(() => {
    console.error("Page failed to load:", error);
  }, [error]);

  return (
    <NetworkUnavailableScreen
      isChecking={isRetrying}
      onRetry={() => startTransition(() => reset())}
      title="Couldn't load this page"
      description="A connection or server issue prevented Backlify from loading. Check your connection and try again."
      watermark="OFFLINE"
      showHeader={false}
    />
  );
}
