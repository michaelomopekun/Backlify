"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import {
  IconCheck,
  IconCopy,
  IconEye,
  IconEyeOff,
  IconKey,
  IconLock,
  IconPlus,
  IconTrash,
  IconX,
} from "@tabler/icons-react";
import type { ApiKeyPermission, ApiKeyPermissions } from "db";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ApiKeyView {
  id: string;
  name: string;
  tokenPrefix: string;
  tokenSuffix: string;
  permissions: ApiKeyPermissions;
  createdAt: string;
  expiresAt: string | null;
  lastUsedAt: string | null;
  revokedAt: string | null;
}

interface CreatedApiKey extends ApiKeyView {
  token: string;
}

interface Props {
  isPro: boolean;
  initialApiKeys: ApiKeyView[];
}

type ExpiryChoice = "7d" | "30d" | "90d" | "never";
type PermissionResource = keyof ApiKeyPermissions;

const permissionResources: Array<{
  key: PermissionResource;
  label: string;
}> = [
  { key: "backups", label: "Backup" },
  { key: "restores", label: "Restore" },
  { key: "drDrills", label: "DR drill" },
];

const permissionOptions: ApiKeyPermission[] = ["none", "read", "write"];
const permissionBadgeOrder: Array<{ key: PermissionResource; label: string }> = [
  { key: "restores", label: "Restore" },
  { key: "drDrills", label: "DR drill" },
  { key: "backups", label: "Backup" },
];

function PixelRain({ className = "" }: { className?: string }) {
  const fadeId = useId().replace(/:/g, "");
  const cutouts = Array.from({ length: 10 }, (_, row) =>
    Array.from({ length: 50 }, (_, column) => {
      const seed = (row * 47 + column * 29 + row * column * 7) % 19;
      if (seed < 5 + Math.floor(row / 2)) return null;

      const width = 8 + ((seed * 7) % 30);
      return (
        <rect
          key={`${row}-${column}`}
          x={column * 20 + ((row * 13) % 9)}
          y={row * 9 + 2}
          width={width}
          height={5}
        />
      );
    }),
  );

  const fallingPixels = Array.from({ length: 92 }, (_, column) => {
    const seed = (column * 31 + 17) % 23;
    const center = 1 - Math.abs(column - 46) / 58;
    const depth = 14 + Math.round(center * 46) + (seed % 17);
    return Array.from({ length: Math.floor(depth / 7) }, (_, row) => {
      const skip = (seed + row * 11 + column * 3) % 5 === 0;
      if (skip) return null;

      return (
        <rect
          key={`${column}-${row}`}
          x={column * 11}
          y={91 + row * 8}
          width={4 + (seed % 4)}
          height={4}
        />
      );
    });
  });

  return (
    <div
      aria-hidden="true"
      className={`relative overflow-hidden bg-background text-primary ${className}`}
    >
      <svg
        viewBox="0 0 1000 200"
        preserveAspectRatio="xMidYMin slice"
        className="absolute inset-0 size-full"
      >
        <rect width="1000" height="90" fill="currentColor" />
        <g fill="var(--background)">{cutouts}</g>
        <g fill="currentColor">{fallingPixels}</g>
        <linearGradient id={`pixel-fade-${fadeId}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="60%" stopColor="var(--background)" stopOpacity="0" />
          <stop offset="100%" stopColor="var(--background)" />
        </linearGradient>
        <rect y="115" width="1000" height="85" fill={`url(#pixel-fade-${fadeId})`} />
      </svg>
    </div>
  );
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

function maskToken(apiKey: Pick<ApiKeyView, "tokenPrefix" | "tokenSuffix">): string {
  return `${apiKey.tokenPrefix}••••••••••••${apiKey.tokenSuffix}`;
}

function errorFromPayload(payload: unknown, fallback: string): string {
  if (
    typeof payload === "object" &&
    payload !== null &&
    "error" in payload &&
    typeof payload.error === "string"
  ) {
    return payload.error;
  }
  return fallback;
}

function PermissionRadio({
  resource,
  value,
  option,
  disabled,
  onChange,
}: {
  resource: PermissionResource;
  value: ApiKeyPermission;
  option: ApiKeyPermission;
  disabled?: boolean;
  onChange: (permission: ApiKeyPermission) => void;
}) {
  const id = `permission-${resource}-${option}`;
  return (
    <label
      htmlFor={id}
      className={`flex min-h-11 cursor-pointer items-center justify-center ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
    >
      <input
        id={id}
        type="radio"
        name={`permission-${resource}`}
        value={option}
        checked={value === option}
        disabled={disabled}
        onChange={() => onChange(option)}
        className="peer sr-only"
        aria-label={`${resource} ${option}`}
      />
      <span className="size-5 rounded-full border border-border-strong transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
    </label>
  );
}

function PermissionEditor({
  permissions,
  isPro,
  onChange,
}: {
  permissions: ApiKeyPermissions;
  isPro: boolean;
  onChange: (resource: PermissionResource, permission: ApiKeyPermission) => void;
}) {
  return (
    <fieldset className="min-w-0">
      <legend className="mb-2 flex w-full items-center justify-between gap-3">
        <span className="text-sm font-medium text-foreground">Permissions</span>
        <span className="text-xs text-muted-foreground">Read is the safe default</span>
      </legend>
      <div className="overflow-x-auto rounded-lg border border-border">
        <div className="min-w-[30rem]">
          <div className="grid grid-cols-[minmax(8rem,1fr)_repeat(3,4.5rem)] items-center border-b border-border bg-muted/40 px-3 text-xs text-muted-foreground sm:grid-cols-[minmax(10rem,1fr)_repeat(3,5rem)]">
            <span className="py-2">Resource</span>
            {permissionOptions.map((option) => (
              <span className="text-center capitalize" key={option}>
                {option}
              </span>
            ))}
          </div>
          {permissionResources.map(({ key, label }) => {
            const locked = key === "drDrills" && !isPro;
            return (
              <div
                key={key}
                className="grid grid-cols-[minmax(8rem,1fr)_repeat(3,4.5rem)] items-center border-b border-border px-3 last:border-b-0 sm:grid-cols-[minmax(10rem,1fr)_repeat(3,5rem)]"
              >
                <span className="flex items-center gap-2 py-1 text-sm text-foreground">
                  {label}
                  {locked && (
                    <Badge variant="secondary" className="gap-1 px-1.5 text-[10px]">
                      <IconLock aria-hidden="true" />
                      Pro
                    </Badge>
                  )}
                </span>
                {permissionOptions.map((option) => (
                  <PermissionRadio
                    key={option}
                    resource={key}
                    value={permissions[key]}
                    option={option}
                    disabled={locked}
                    onChange={(permission) => onChange(key, permission)}
                  />
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </fieldset>
  );
}

function ExpiryEditor({
  value,
  isPro,
  onChange,
}: {
  value: ExpiryChoice;
  isPro: boolean;
  onChange: (expiry: ExpiryChoice) => void;
}) {
  const options: Array<{ value: ExpiryChoice; label: string; locked?: boolean }> = [
    { value: "7d", label: "7 days" },
    { value: "30d", label: "30 days" },
    { value: "90d", label: "90 days" },
    { value: "never", label: "Never", locked: !isPro },
  ];

  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-foreground">Expires</legend>
      <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted/30 p-1 sm:grid-cols-4">
        {options.map((option) => {
          const disabled = Boolean(option.locked);
          return (
            <label
              key={option.value}
              className={`flex min-h-11 items-center justify-center gap-1.5 rounded-md px-2 text-sm transition-colors ${
                disabled
                  ? "cursor-not-allowed text-muted-foreground/60"
                  : value === option.value
                    ? "cursor-pointer bg-secondary text-foreground"
                    : "cursor-pointer text-muted-foreground hover:text-foreground"
              }`}
            >
              <input
                type="radio"
                name="expiresIn"
                value={option.value}
                checked={value === option.value}
                disabled={disabled}
                onChange={() => onChange(option.value)}
                className="sr-only"
              />
              {option.label}
              {option.locked && <IconLock aria-hidden="true" className="size-3.5" />}
              {!isPro && option.value === "never" && (
                <span className="sr-only">Requires Pro</span>
              )}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

function PermissionBadges({ permissions }: { permissions: ApiKeyPermissions }) {
  const tone: Record<PermissionResource, string> = {
    backups: "border-primary/20 bg-primary/20 text-foreground",
    restores: "border-success/20 bg-success/20 text-foreground",
    drDrills: "border-info/20 bg-info/20 text-foreground",
  };

  return (
    <div className="flex flex-wrap gap-2">
      {permissionBadgeOrder.map(({ key, label }) => {
        const permission = permissions[key];
        if (permission === "none") return null;
        return (
          <Badge
            key={key}
            variant="outline"
            className={`rounded-md px-3 py-1 text-sm font-medium ${tone[key]}`}
          >
            {label}
          </Badge>
        );
      })}
      {Object.values(permissions).every((permission) => permission === "none") && (
        <span className="text-xs text-muted-foreground">No resource access</span>
      )}
    </div>
  );
}

function PixelDialogHeader() {
  return (
    <div className="relative h-52 overflow-hidden border-b border-border sm:h-60">
      <PixelRain className="absolute inset-0" />
    </div>
  );
}

function PreviewField({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-14 items-center gap-3 rounded-lg border border-border bg-background px-4">
      <IconKey aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      {children}
    </div>
  );
}

export function ApiKeysPageClient({ isPro, initialApiKeys }: Props) {
  const [apiKeys, setApiKeys] = useState(initialApiKeys);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [name, setName] = useState("");
  const [expiresIn, setExpiresIn] = useState<ExpiryChoice>("90d");
  const [permissions, setPermissions] = useState<ApiKeyPermissions>({
    backups: "read",
    restores: "write",
    drDrills: isPro ? "read" : "none",
  });
  const [createdKey, setCreatedKey] = useState<CreatedApiKey | null>(null);
  const [showCreatedKey, setShowCreatedKey] = useState(false);
  const [copiedCreatedKey, setCopiedCreatedKey] = useState(false);
  const [showMaskedKeys, setShowMaskedKeys] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [currentTime, setCurrentTime] = useState(0);

  useEffect(() => {
    const updateCurrentTime = () => setCurrentTime(Date.now());
    const initialUpdate = window.setTimeout(updateCurrentTime, 0);
    const interval = window.setInterval(updateCurrentTime, 60_000);

    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(interval);
    };
  }, []);

  function openCreateDialog() {
    setName("");
    setExpiresIn("90d");
    setPermissions({
      backups: "read",
      restores: "write",
      drDrills: isPro ? "read" : "none",
    });
    setCreatedKey(null);
    setShowCreatedKey(false);
    setCopiedCreatedKey(false);
    setError("");
    setNotice("");
    setDialogOpen(true);
  }

  function closeDialog(open: boolean) {
    setDialogOpen(open);
    if (!open) {
      setCreatedKey(null);
      setShowCreatedKey(false);
      setCopiedCreatedKey(false);
    }
  }

  async function createApiKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      const response = await fetch("/api/user/api-keys", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, permissions, expiresIn }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(errorFromPayload(payload, "Could not create API key"));
      }

      const created = payload.apiKey as CreatedApiKey;
      const metadata: ApiKeyView = {
        id: created.id,
        name: created.name,
        tokenPrefix: created.tokenPrefix,
        tokenSuffix: created.tokenSuffix,
        permissions: created.permissions,
        createdAt: created.createdAt,
        expiresAt: created.expiresAt,
        lastUsedAt: created.lastUsedAt,
        revokedAt: created.revokedAt,
      };
      setApiKeys((current) => [metadata, ...current]);
      setCreatedKey(created);
      setNotice("API key created. Copy it now; you will not be able to view it again.");
    } catch (createError) {
      setError(createError instanceof Error ? createError.message : "Could not create API key");
    } finally {
      setSaving(false);
    }
  }

  async function copyCreatedKey() {
    if (!createdKey) return;
    setError("");
    try {
      await navigator.clipboard.writeText(createdKey.token);
      setCopiedCreatedKey(true);
    } catch {
      setError("Clipboard access is unavailable. Select and copy the key manually.");
      setShowCreatedKey(true);
    }
  }

  async function revokeApiKey(apiKey: ApiKeyView) {
    const confirmed = window.confirm(`Revoke "${apiKey.name}"? This cannot be undone.`);
    if (!confirmed) return;

    setRevokingId(apiKey.id);
    setError("");
    try {
      const response = await fetch(`/api/user/api-keys/${encodeURIComponent(apiKey.id)}`, {
        method: "DELETE",
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(errorFromPayload(payload, "Could not revoke API key"));
      }
      setApiKeys((current) =>
        current.map((item) =>
          item.id === apiKey.id ? { ...item, revokedAt: new Date().toISOString() } : item,
        ),
      );
      setNotice(`"${apiKey.name}" was revoked.`);
    } catch (revokeError) {
      setError(revokeError instanceof Error ? revokeError.message : "Could not revoke API key");
    } finally {
      setRevokingId(null);
    }
  }

  function updatePermission(resource: PermissionResource, permission: ApiKeyPermission) {
    setPermissions((current) => ({ ...current, [resource]: permission }));
  }

  return (
    <main className="min-h-screen bg-background px-4 py-6 text-foreground sm:px-8 sm:py-10">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 sm:gap-9">
        <div className="overflow-hidden rounded-2xl bg-card">
          <PixelRain className="h-52 sm:h-[17rem]" />
        </div>

        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="font-sans text-4xl font-medium leading-tight sm:text-5xl">
            API Key
          </h1>
          <Button
            type="button"
            variant="outline"
            onClick={openCreateDialog}
            className="min-h-11 cursor-pointer px-5 text-base"
          >
            <IconPlus data-icon="inline-start" aria-hidden="true" />
            Create key
          </Button>
        </header>

        <div aria-live="polite" className="min-h-5">
          {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        </div>

        {apiKeys.length === 0 ? (
          <Card className="border-border bg-card">
            <CardContent className="flex flex-col items-center gap-3 px-6 py-12 text-center">
              <IconKey aria-hidden="true" className="size-7 text-primary" />
              <h2 className="text-base font-medium">No API keys yet</h2>
              <p className="max-w-sm text-sm text-muted-foreground">
                Create a key to authenticate Backlify CLI or connect a trusted backend.
              </p>
              <Button type="button" onClick={openCreateDialog} className="mt-2 min-h-11 cursor-pointer">
                <IconPlus data-icon="inline-start" aria-hidden="true" />
                Create your first key
              </Button>
            </CardContent>
          </Card>
        ) : (
          <section aria-label="Your API keys" className="flex flex-col gap-2">
            {apiKeys.map((apiKey) => {
              const isExpired =
                currentTime > 0 &&
                apiKey.expiresAt !== null &&
                Date.parse(apiKey.expiresAt) <= currentTime;
              const status = apiKey.revokedAt
                ? "Revoked"
                : isExpired
                  ? "Expired"
                  : null;
              const isMasked = showMaskedKeys[apiKey.id] ?? true;

              return (
                <Card
                  key={apiKey.id}
                  className="gap-0 rounded-2xl border-0 bg-card p-6 ring-0 sm:p-10"
                >
                  <CardHeader className="gap-0 p-0">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <CardTitle className="truncate font-sans text-2xl font-medium leading-tight sm:text-4xl">
                          {apiKey.name}
                        </CardTitle>
                        {status && (
                          <Badge variant="destructive" className="mt-2 rounded-md px-3 py-1 text-sm">
                            {status}
                          </Badge>
                        )}
                      </div>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Revoke ${apiKey.name}`}
                        title={`Revoke ${apiKey.name}`}
                        disabled={Boolean(status) || revokingId === apiKey.id}
                        onClick={() => revokeApiKey(apiKey)}
                        className="size-11 shrink-0 cursor-pointer text-muted-foreground hover:text-destructive sm:size-12"
                      >
                        {revokingId === apiKey.id ? (
                          <span className="sr-only">Revoking key</span>
                        ) : (
                          <IconTrash aria-hidden="true" data-icon="inline-start" />
                        )}
                      </Button>
                    </div>
                    <div className="mt-5 flex min-w-0 items-center gap-3">
                      <code className="min-w-0 truncate rounded-xl border-2 border-border bg-background px-4 py-2.5 font-mono text-base text-foreground sm:text-3xl">
                        {isMasked ? "••••••••••••••••••••" : maskToken(apiKey)}
                      </code>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={isMasked ? `Show ${apiKey.name} token prefix` : `Hide ${apiKey.name} token`}
                        title="Only the prefix and final four characters are available after creation"
                        onClick={() =>
                          setShowMaskedKeys((current) => ({ ...current, [apiKey.id]: !isMasked }))
                        }
                        className="size-11 shrink-0 cursor-pointer text-muted-foreground sm:size-12"
                      >
                        {isMasked ? <IconEye aria-hidden="true" /> : <IconEyeOff aria-hidden="true" />}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="mt-5 p-0">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <PermissionBadges permissions={apiKey.permissions} />
                      <p className="text-sm text-muted-foreground sm:text-base">
                        Created: {formatDate(apiKey.createdAt)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </section>
        )}
      </div>

      <Dialog open={dialogOpen} onOpenChange={closeDialog}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[92vh] max-w-2xl gap-0 overflow-y-auto border-border bg-card p-0 sm:max-w-[43rem]"
        >
          <PixelDialogHeader />

          {createdKey ? (
            <div className="flex flex-col gap-6 p-5 sm:p-8">
              <header className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <DialogTitle className="text-lg font-semibold">Your API key is ready</DialogTitle>
                  <DialogDescription>
                    Copy it now and store it somewhere safe. The full key will not be shown again.
                  </DialogDescription>
                </div>
                <DialogClose asChild>
                  <Button type="button" variant="ghost" size="icon" aria-label="Close dialog" className="size-10 shrink-0 cursor-pointer text-muted-foreground">
                    <IconX aria-hidden="true" />
                  </Button>
                </DialogClose>
              </header>
              <PreviewField>
                <code className="min-w-0 flex-1 truncate font-mono text-sm text-foreground" aria-label="New API key">
                  {showCreatedKey ? createdKey.token : maskToken(createdKey)}
                </code>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={showCreatedKey ? "Hide full API key" : "Show full API key"}
                  onClick={() => setShowCreatedKey((visible) => !visible)}
                  className="size-10 shrink-0 cursor-pointer text-muted-foreground"
                >
                  {showCreatedKey ? <IconEyeOff aria-hidden="true" /> : <IconEye aria-hidden="true" />}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={copiedCreatedKey ? "API key copied" : "Copy full API key"}
                  onClick={copyCreatedKey}
                  className="size-10 shrink-0 cursor-pointer text-muted-foreground"
                >
                  {copiedCreatedKey ? (
                    <IconCheck aria-hidden="true" />
                  ) : (
                    <IconCopy aria-hidden="true" />
                  )}
                </Button>
              </PreviewField>
              {copiedCreatedKey && (
                <p role="status" className="text-sm text-muted-foreground">
                  API key copied to clipboard.
                </p>
              )}
              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-muted-foreground">You will only see the full key once.</span>
                <Button type="button" onClick={() => closeDialog(false)} className="min-h-11 cursor-pointer">
                  <IconCheck data-icon="inline-start" aria-hidden="true" />
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={createApiKey} className="flex flex-col gap-6 p-5 sm:p-8">
              <header className="flex items-start justify-between gap-4">
                <div className="flex flex-col gap-2">
                  <DialogTitle className="text-lg font-semibold">Create API key</DialogTitle>
                  <DialogDescription>
                    Use it from your backend. Never ship it to the browser.
                  </DialogDescription>
                </div>
                <DialogClose asChild>
                  <Button type="button" variant="ghost" size="icon" aria-label="Close dialog" className="size-10 shrink-0 cursor-pointer text-muted-foreground">
                    <IconX aria-hidden="true" />
                  </Button>
                </DialogClose>
              </header>

              <div className="flex flex-col gap-2">
                <Label htmlFor="api-key-name" className="text-sm font-medium">Name</Label>
                <Input
                  id="api-key-name"
                  name="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Production backend"
                  maxLength={100}
                  required
                  autoFocus
                  className="h-11 rounded-lg bg-background px-4 text-sm"
                />
              </div>

              <PermissionEditor
                permissions={permissions}
                isPro={isPro}
                onChange={updatePermission}
              />
              <ExpiryEditor value={expiresIn} isPro={isPro} onChange={setExpiresIn} />

              <fieldset className="flex flex-col gap-2">
                <legend className="text-sm font-medium text-foreground">Preview</legend>
                <PreviewField>
                  <code className="min-w-0 flex-1 truncate font-mono text-sm text-foreground">
                    bk_live_••••••••••••••••••••
                  </code>
                  <span className="text-xs text-muted-foreground">Generated on create</span>
                </PreviewField>
              </fieldset>

              {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              <div className="flex flex-col-reverse gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-muted-foreground">You will only see the full key once.</span>
                <div className="flex justify-end gap-2">
                  <DialogClose asChild>
                    <Button type="button" variant="ghost" className="min-h-11 cursor-pointer">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button
                    type="submit"
                    disabled={saving || !name.trim()}
                    className="min-h-11 cursor-pointer bg-foreground px-5 text-background hover:bg-foreground/90"
                  >
                    {saving ? "Creating..." : "Create key"}
                    {!saving && <kbd className="ml-1 rounded border border-primary-foreground/20 px-1.5 py-0.5 text-[10px]">Enter</kbd>}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </main>
  );
}
