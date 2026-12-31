"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { IconRefresh } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";

export function NetworkUnavailableScreen({
  isChecking,
  onRetry,
  retryMessage,
  title = "Can't reach Backlify",
  description,
  watermark = "OFFLINE",
  showHeader = true,
}: {
  isChecking: boolean;
  onRetry: () => void;
  retryMessage?: string;
  title?: string;
  description?: string;
  watermark?: string;
  showHeader?: boolean;
}) {
  return (
    <main
      data-surface="product"
      className={`fixed inset-x-0 bottom-0 z-[100] overflow-hidden bg-background text-foreground ${
        showHeader ? "top-12" : "top-0"
      }`}
    >
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-[14%] select-none overflow-hidden bg-gradient-to-b from-foreground/[0.06] to-foreground/[0.0] bg-clip-text text-center font-pixeloid text-[clamp(5rem,23vw,37.5rem)] font-normal leading-[1.45] text-transparent max-sm:left-1/2 max-sm:right-auto max-sm:top-[13%] max-sm:w-max max-sm:-translate-x-1/2 max-sm:scale-x-[0.34] max-sm:scale-y-[1.1] max-sm:text-[clamp(16rem,78vw,20rem)] max-sm:from-foreground/[0.045] max-sm:to-foreground/[0.00]"
      >
        {watermark}
      </span>

      <section
        aria-labelledby="connection-title"
        className="absolute left-1/2 top-[60%] flex w-full -translate-x-1/2 -translate-y-1/2 flex-col items-center px-4 text-center max-sm:top-[50%]"
      >
        <h1
          id="connection-title"
          className="font-pixeloid text-[clamp(1rem,1.7vw,3rem)] font-normal leading-[1.45] text-foreground"
        >
          {title}
        </h1>

        {description && (
          <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
            {description}
          </p>
        )}

        <Button
          type="button"
          size="lg"
          disabled={isChecking}
          onClick={onRetry}
          className="mt-7 h-8 min-w-32 gap-2 rounded-md border-2 border-primary/60 bg-primary px-4 text-xs font-semibold text-primary-foreground hover:bg-primary/90 max-sm:h-[34px] max-sm:min-w-[115px] max-sm:gap-[10px] max-sm:rounded-[12px] max-sm:px-[11px]"
        >
          <IconRefresh
            aria-hidden="true"
            className={isChecking ? "animate-spin motion-reduce:animate-none" : ""}
            data-icon="inline-start"
          />
          {isChecking ? "Retrying..." : "Retry"}
        </Button>

        {retryMessage && (
          <p aria-live="polite" className="mt-3 text-xs text-muted-foreground">
            {retryMessage}
          </p>
        )}
      </section>
    </main>
  );
}

let connectionFailureDetected = false;
const connectionStatusSubscribers = new Set<() => void>();

function subscribeToConnectionStatus(subscriber: () => void) {
  connectionStatusSubscribers.add(subscriber);
  return () => connectionStatusSubscribers.delete(subscriber);
}

function getConnectionStatusSnapshot() {
  return connectionFailureDetected || (typeof navigator !== "undefined" && !navigator.onLine);
}

function notifyConnectionStatusChange() {
  connectionStatusSubscribers.forEach((subscriber) => subscriber());
}

function markConnectionFailure() {
  if (connectionFailureDetected) return;
  connectionFailureDetected = true;
  notifyConnectionStatusChange();
}

function markConnectionRestored() {
  if (!connectionFailureDetected) return;
  connectionFailureDetected = false;
  notifyConnectionStatusChange();
}

function isSameOriginRequest(input: RequestInfo | URL): boolean {
  const requestUrl =
    input instanceof Request ? input.url : input instanceof URL ? input.href : input;

  try {
    return new URL(requestUrl, window.location.href).origin === window.location.origin;
  } catch {
    return false;
  }
}

export function NetworkStatusGate({
  children,
}: {
  children: React.ReactNode;
}) {
  const isOffline = useSyncExternalStore(
    subscribeToConnectionStatus,
    getConnectionStatusSnapshot,
    () => false,
  );
  const [isChecking, setIsChecking] = useState(false);
  const [retryMessage, setRetryMessage] = useState("");
  const checkingRef = useRef(false);

  const checkConnection = useCallback(async () => {
    if (checkingRef.current) return;

    checkingRef.current = true;
    setIsChecking(true);
    setRetryMessage("");

    try {
      await fetch("/api/auth/me", { cache: "no-store" });
      markConnectionRestored();
    } catch (error) {
      if (!(error instanceof TypeError)) throw error;
      setRetryMessage("Backlify is still unreachable. Check your connection and try again.");
    } finally {
      checkingRef.current = false;
      setIsChecking(false);
    }
  }, []);

  useEffect(() => {
    const originalFetch = window.fetch;
    const wrappedFetch: typeof window.fetch = async (...args) => {
      try {
        return await Reflect.apply(originalFetch, window, args);
      } catch (error) {
        if (error instanceof TypeError && isSameOriginRequest(args[0])) {
          window.dispatchEvent(new Event("backlify:network-error"));
        }
        throw error;
      }
    };

    const handleOffline = markConnectionFailure;
    const handleNetworkError = markConnectionFailure;
    const handleOnline = () => void checkConnection();

    window.fetch = wrappedFetch;
    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    window.addEventListener("backlify:network-error", handleNetworkError);

    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("backlify:network-error", handleNetworkError);
      if (window.fetch === wrappedFetch) window.fetch = originalFetch;
    };
  }, [checkConnection]);

  return (
    <>
      <div inert={isOffline} aria-hidden={isOffline}>
        {children}
      </div>

      {isOffline && (
        <NetworkUnavailableScreen
          isChecking={isChecking}
          onRetry={() => void checkConnection()}
          retryMessage={retryMessage}
        />
      )}
    </>
  );
}
