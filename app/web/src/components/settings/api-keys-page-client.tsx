"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import {
  IconAlertTriangle,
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface ApiKeyView {
  id: string;
  name: string;
  canReveal: boolean;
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
  { key: "projects", label: "Projects" },
  { key: "backups", label: "Backup" },
  { key: "restores", label: "Restore" },
  { key: "drDrills", label: "DR drill" },
];

const permissionOptions: ApiKeyPermission[] = ["none", "read", "write"];
const permissionBadgeOrder: Array<{ key: PermissionResource; label: string }> = [
  { key: "projects", label: "Projects" },
  { key: "restores", label: "Restore" },
  { key: "drDrills", label: "DR drill" },
  { key: "backups", label: "Backup" },
];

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
      className={`flex min-h-9 cursor-pointer items-center justify-center sm:min-h-[37px] ${disabled ? "cursor-not-allowed opacity-45" : ""}`}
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
      <span className="size-4 rounded-full border border-border-strong transition-colors peer-checked:border-primary peer-checked:bg-primary peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring" />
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
        <span className="text-[13px] leading-4 font-medium text-foreground">Permissions</span>
        <span className="text-xs leading-4 text-muted-foreground">CLI init needs Projects: write</span>
      </legend>
      <div className="min-w-0 overflow-hidden rounded-[10px] border border-border">
        <div className="grid grid-cols-[minmax(0,1fr)_repeat(3,minmax(2rem,3.5rem))] items-center bg-muted/40 px-3.5 text-xs leading-4 text-muted-foreground">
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
              className="grid grid-cols-[minmax(0,1fr)_repeat(3,minmax(2rem,3.5rem))] items-center border-t border-border px-3.5"
            >
              <span className="flex items-center gap-1.5 py-1 text-[13px] leading-4 text-foreground">
                {label}
                {locked && (
                  <Badge variant="secondary" className="h-[18px] gap-1 rounded-[5px] px-1.5 text-[10px]">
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
    // { value: "90d", label: "90 days" },
    { value: "never", label: "Never", locked: !isPro },
  ];

  return (
    <fieldset>
      <legend className="mb-2 text-[13px] leading-4 font-medium text-foreground">Expires</legend>
      <div className="grid grid-cols-4 gap-0.5 rounded-[10px] border border-border bg-muted/30 p-[3px]">
        {options.map((option) => {
          const disabled = Boolean(option.locked);
          return (
            <label
              key={option.value}
              className={`flex min-h-9 items-center justify-center gap-1 rounded-[7px] px-2 text-[13px] leading-4 transition-colors sm:min-h-[28px] ${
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
    projects: "border-primary/20 bg-primary/20 text-foreground",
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
            className={`rounded-md px-2 py-0.5 text-xs font-medium ${tone[key]}`}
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

function MatrixArt({
  className = "",
  variant,
}: {
  className?: string;
  variant: "card" | "dialog";
}) {
  return (
    <div
      aria-hidden="true"
      className={`bg-card ${className}`}
      style={{
        backgroundImage: `url('/api-key-${variant}-dither.svg')`,
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
        backgroundSize: variant === "card" ? "min(100%, 704px) auto" : "min(100%, 480px) auto",
      }}
    />
  );
}

function PixelDialogHeader() {
  return <MatrixArt variant="dialog" className="h-[149px] shrink-0 rounded-t-[15px]" />;
}

function PreviewField({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-10 items-center gap-2 rounded-[10px] border border-border bg-muted/40 px-3">
      <IconKey aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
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
    projects: "none",
    backups: "read",
    restores: "write",
    drDrills: isPro ? "read" : "none",
  });
  const [createdKey, setCreatedKey] = useState<CreatedApiKey | null>(null);
  const [showCreatedKey, setShowCreatedKey] = useState(false);
  const [copiedCreatedKey, setCopiedCreatedKey] = useState(false);
  const [availableTokens, setAvailableTokens] = useState<Record<string, string>>({});
  const [copyVerificationKey, setCopyVerificationKey] = useState<ApiKeyView | null>(null);
  const [copyVerificationToken, setCopyVerificationToken] = useState<string | null>(null);
  const [copyDialogOpen, setCopyDialogOpen] = useState(false);
  const [copyCode, setCopyCode] = useState("");
  const [copyCodeStatus, setCopyCodeStatus] = useState("");
  const [copyError, setCopyError] = useState("");
  const [sendingCopyCode, setSendingCopyCode] = useState(false);
  const [verifyingCopyCode, setVerifyingCopyCode] = useState(false);
  const [showMaskedKeys, setShowMaskedKeys] = useState<Record<string, boolean>>({});
  const [saving, setSaving] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [keyToRevoke, setKeyToRevoke] = useState<ApiKeyView | null>(null);
  const [revokeConfirmation, setRevokeConfirmation] = useState("");
  const [revokeError, setRevokeError] = useState("");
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
      projects: "none",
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
        canReveal: created.canReveal,
        tokenPrefix: created.tokenPrefix,
        tokenSuffix: created.tokenSuffix,
        permissions: created.permissions,
        createdAt: created.createdAt,
        expiresAt: created.expiresAt,
        lastUsedAt: created.lastUsedAt,
        revokedAt: created.revokedAt,
      };
      setApiKeys((current) => [metadata, ...current]);
      setAvailableTokens((current) => ({ ...current, [metadata.id]: created.token }));
      setCreatedKey(created);
      setNotice("API key created. Copy it now or verify your email to copy it later.");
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

  async function sendCopyVerificationCode(apiKey: ApiKeyView) {
    setSendingCopyCode(true);
    setCopyError("");
    setCopyCodeStatus("");
    try {
      const response = await fetch(
        `/api/user/api-keys/${encodeURIComponent(apiKey.id)}/reveal-code`,
        { method: "POST" },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(errorFromPayload(payload, "Could not send a verification code"));
      }
      setCopyCodeStatus("A verification code was sent to your account email.");
    } catch (requestError) {
      setCopyError(requestError instanceof Error ? requestError.message : "Could not send a verification code");
    } finally {
      setSendingCopyCode(false);
    }
  }

  async function copyApiKey(apiKey: ApiKeyView) {
    const token = availableTokens[apiKey.id];
    if (token) {
      setError("");
      try {
        await navigator.clipboard.writeText(token);
        setNotice(`${apiKey.name} copied to clipboard.`);
      } catch {
        setError("Clipboard access is unavailable. Allow clipboard access and try again.");
      }
      return;
    }

    if (!apiKey.canReveal) {
      setError(
        "This key was created before secure copying was available. Its original token cannot be recovered; create a replacement key.",
      );
      return;
    }

    setError("");
    setNotice("");
    setCopyVerificationKey(apiKey);
    setCopyVerificationToken(null);
    setCopyCode("");
    setCopyCodeStatus("");
    setCopyError("");
    setCopyDialogOpen(true);
    await sendCopyVerificationCode(apiKey);
  }

  function closeCopyDialog(open: boolean) {
    setCopyDialogOpen(open);
    if (!open) {
      setCopyVerificationKey(null);
      setCopyVerificationToken(null);
      setCopyCode("");
      setCopyCodeStatus("");
      setCopyError("");
    }
  }

  async function verifyCopyCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!copyVerificationKey) return;

    setVerifyingCopyCode(true);
    setCopyError("");
    try {
      const response = await fetch(
        `/api/user/api-keys/${encodeURIComponent(copyVerificationKey.id)}/reveal`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ code: copyCode }),
        },
      );
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(errorFromPayload(payload, "Could not verify the code"));
      }
      if (typeof payload.token !== "string") {
        throw new Error("The verified API key was not returned.");
      }

      setAvailableTokens((current) => ({
        ...current,
        [copyVerificationKey.id]: payload.token,
      }));
      setCopyVerificationToken(payload.token);
      setCopyCodeStatus("Verification complete. This key is available to copy until you leave this page.");
      setCopyCode("");
    } catch (verificationError) {
      setCopyError(verificationError instanceof Error ? verificationError.message : "Could not verify the code");
    } finally {
      setVerifyingCopyCode(false);
    }
  }

  async function copyVerifiedApiKey() {
    if (!copyVerificationKey || !copyVerificationToken) return;
    try {
      await navigator.clipboard.writeText(copyVerificationToken);
      setNotice(`${copyVerificationKey.name} copied to clipboard.`);
      closeCopyDialog(false);
    } catch {
      setCopyError("Clipboard access is unavailable. Select and copy the key shown above.");
    }
  }

  function openRevokeDialog(apiKey: ApiKeyView) {
    setKeyToRevoke(apiKey);
    setRevokeConfirmation("");
    setRevokeError("");
  }

  function closeRevokeDialog(open: boolean) {
    if (open || revokingId) return;
    setKeyToRevoke(null);
    setRevokeConfirmation("");
    setRevokeError("");
  }

  async function revokeApiKey(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const apiKey = keyToRevoke;
    if (!apiKey || revokeConfirmation !== apiKey.name || revokingId) return;

    setRevokingId(apiKey.id);
    setRevokeError("");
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
      setAvailableTokens((current) => {
        const next = { ...current };
        delete next[apiKey.id];
        return next;
      });
      setNotice(`"${apiKey.name}" was revoked.`);
      setKeyToRevoke(null);
      setRevokeConfirmation("");
    } catch (revokeError) {
      setRevokeError(revokeError instanceof Error ? revokeError.message : "Could not revoke API key");
    } finally {
      setRevokingId(null);
    }
  }

  function updatePermission(resource: PermissionResource, permission: ApiKeyPermission) {
    setPermissions((current) => ({ ...current, [resource]: permission }));
  }

  return (
    <section className="w-full max-w-6xl pb-24 font-sans">
      <header className="mb-10">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-[28px]">
          API Keys
        </h1>
        <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
          Manage your account&apos;s API keys
        </p>
      </header>

      <div className="grid gap-5 xl:grid-cols-[minmax(17rem,21.25rem)_minmax(0,45.25rem)]">
        <div className="pt-1">
          <h2 className="text-sm font-semibold text-foreground">Keys</h2>
          <p className="mt-2 max-w-sm text-xs leading-5 text-muted-foreground">
            One account subscription covers all organizations you own. Usage limits are shared across them.
          </p>
        </div>
        <Card className="w-full max-w-[420px] gap-[3px] rounded-[17px] border-0 bg-card p-[7px] ring-0">
          <MatrixArt variant="card" className="aspect-[704/149] w-full rounded-[12px]" />
          <CardHeader className="flex h-[58px] items-center justify-between gap-2 px-[13px] pt-5 pb-[10px]">
            <CardTitle className="font-sans text-[21px] leading-[26px] font-medium">
              API Key
            </CardTitle>
            <Button
              type="button"
              variant="outline"
              onClick={openCreateDialog}
              className="h-7 min-w-[109px] cursor-pointer rounded-[10px] border-border bg-muted/40 px-[7px] text-[13px] font-normal"
            >
              <IconPlus data-icon="inline-start" aria-hidden="true" />
              New keys
            </Button>
          </CardHeader>
          {apiKeys.length > 0 && (
            <CardContent className="flex flex-col gap-1.5 p-0">
              <section aria-label="Your API keys" className="flex flex-col gap-1.5">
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
                      className="gap-0 rounded-[10px] border-0 bg-background p-3 ring-0"
                    >
                      <CardHeader className="gap-0 p-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <CardTitle className="truncate font-sans text-base font-normal leading-5">
                              {apiKey.name}
                            </CardTitle>
                            {status && (
                              <Badge variant="destructive" className="mt-1 rounded-md px-2 py-0.5 text-[10px]">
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
                            onClick={() => openRevokeDialog(apiKey)}
                            className="size-9 shrink-0 cursor-pointer text-muted-foreground hover:text-destructive"
                          >
                            {revokingId === apiKey.id ? (
                              <span className="sr-only">Revoking key</span>
                            ) : (
                              <IconTrash aria-hidden="true" data-icon="inline-start" />
                            )}
                          </Button>
                        </div>
                        <div className="mt-1 flex min-w-0 items-center gap-1">
                          <code className="min-w-0 truncate rounded-[8px] border border-border bg-background px-2.5 py-1 font-mono text-xs text-foreground">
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
                            className="size-8 shrink-0 cursor-pointer text-muted-foreground"
                          >
                            {isMasked ? <IconEye aria-hidden="true" /> : <IconEyeOff aria-hidden="true" />}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Copy ${apiKey.name} API key`}
                            title={
                              apiKey.canReveal
                                ? availableTokens[apiKey.id]
                                  ? "Copy API key"
                                  : "Verify your email to copy this key"
                                : "Original token cannot be recovered; create a replacement key"
                            }
                            disabled={Boolean(status)}
                            onClick={() => copyApiKey(apiKey)}
                            className="size-8 shrink-0 cursor-pointer text-foreground/80 hover:text-foreground disabled:cursor-not-allowed"
                          >
                            <IconCopy aria-hidden="true" />
                          </Button>
                        </div>
                      </CardHeader>
                      <CardContent className="mt-1 p-0">
                        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                          <PermissionBadges permissions={apiKey.permissions} />
                          <p className="text-[11px] text-muted-foreground">
                            Created: {formatDate(apiKey.createdAt)}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </section>
            </CardContent>
          )}
        </Card>
      </div>

      <div aria-live="polite" className="mt-6 min-h-5">
        {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>

      <Dialog open={dialogOpen} onOpenChange={closeDialog}>
        <DialogContent
          showCloseButton={false}
          overlayClassName="supports-backdrop-filter:backdrop-blur-[7.5px]"
          className="flex max-h-[calc(100dvh-1rem)] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-y-auto rounded-2xl border border-border bg-card p-0 ring-0 sm:max-w-[30rem]"
        >
          <PixelDialogHeader />

          <header className="flex w-full items-start justify-between gap-3 px-6 pt-[22px] pb-1">
            <div className="flex min-w-0 flex-col gap-1">
              <DialogTitle className="text-base leading-6 font-semibold tracking-[-0.01em]">
                {createdKey ? "Your API key is ready" : "Create API key"}
              </DialogTitle>
              <DialogDescription className="text-[13px] leading-4 tracking-[-0.01em]">
                {createdKey
                  ? "Copy it now, or verify your email later to copy it again."
                  : "Use it from your backend. Never ship it to the browser."}
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close dialog"
                className="size-8 shrink-0 cursor-pointer text-muted-foreground"
              >
                <IconX aria-hidden="true" />
              </Button>
            </DialogClose>
          </header>

          {createdKey ? (
            <div className="flex w-full flex-col gap-5 px-6 pt-5 pb-6">
              <PreviewField>
                <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground" aria-label="New API key">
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
                <span className="text-xs text-muted-foreground">You can verify your email to copy it later.</span>
                <Button type="button" onClick={() => closeDialog(false)} className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]">
                  <IconCheck data-icon="inline-start" aria-hidden="true" />
                  Done
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={createApiKey} className="w-full">
              <div className="flex flex-col gap-5 px-6 pt-5 pb-6">
                <div className="flex flex-col gap-2">
                  <Label htmlFor="api-key-name" className="text-[13px] leading-4 font-medium">Name</Label>
                  <Input
                    id="api-key-name"
                    name="name"
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    placeholder="Production backend"
                    maxLength={100}
                    required
                    autoFocus
                    className="h-10 rounded-[10px] bg-muted/40 px-3 text-[13px]"
                  />
                </div>
                <PermissionEditor
                  permissions={permissions}
                  isPro={isPro}
                  onChange={updatePermission}
                />
                <ExpiryEditor value={expiresIn} isPro={isPro} onChange={setExpiresIn} />

                <fieldset className="flex flex-col gap-2">
                  <legend className="text-[13px] leading-4 font-medium text-foreground">Preview</legend>
                  <PreviewField>
                    <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground">
                      bk_live_••••••••••••••••••••
                    </code>
                    <span className="text-xs text-muted-foreground">Generated on create</span>
                  </PreviewField>
                </fieldset>

                {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
              </div>
              <div className="flex min-h-[65px] flex-col-reverse items-start justify-center gap-3 border-t border-border px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs text-muted-foreground">You can verify your email to copy it later.</span>
                <div className="flex justify-end gap-2">
                  <DialogClose asChild>
                    <Button type="button" variant="ghost" className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]">
                      Cancel
                    </Button>
                  </DialogClose>
                  <Button
                    type="submit"
                    disabled={saving || !name.trim()}
                    className="h-9 cursor-pointer rounded-[10px] bg-foreground px-3.5 text-[13px] text-background hover:bg-foreground/90"
                  >
                    {saving ? "Creating..." : "Create key"}
                    {!saving && <kbd className="ml-1 rounded border border-primary-foreground/20 bg-primary-foreground/10 px-1.5 py-0.5 text-[10px]">Enter</kbd>}
                  </Button>
                </div>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={copyDialogOpen} onOpenChange={closeCopyDialog}>
        <DialogContent
          showCloseButton={false}
          className="flex max-h-[calc(100dvh-1rem)] w-full max-w-[calc(100%-2rem)] flex-col gap-0 overflow-y-auto rounded-2xl border border-border bg-card p-0 ring-0 sm:max-w-[30rem]"
        >
          <header className="flex w-full items-start justify-between gap-3 px-6 pt-6 pb-1">
            <div className="flex min-w-0 flex-col gap-1">
              <DialogTitle className="text-base leading-6 font-semibold tracking-[-0.01em]">
                {copyVerificationToken ? "API key verified" : "Verify to copy API key"}
              </DialogTitle>
              <DialogDescription className="text-[13px] leading-4 tracking-[-0.01em]">
                {copyVerificationToken
                  ? "Copy the key now. It will remain available to copy until you leave this page."
                  : "Enter the 6-digit code sent to your account email."}
              </DialogDescription>
            </div>
            <DialogClose asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close verification dialog"
                className="size-8 shrink-0 cursor-pointer text-muted-foreground"
              >
                <IconX aria-hidden="true" />
              </Button>
            </DialogClose>
          </header>

          {copyVerificationToken ? (
            <div className="flex w-full flex-col gap-4 px-6 pt-5 pb-6">
              <PreviewField>
                <code className="min-w-0 flex-1 truncate font-mono text-[13px] text-foreground">
                  {copyVerificationToken}
                </code>
              </PreviewField>
              {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => closeCopyDialog(false)}
                  className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]"
                >
                  Close
                </Button>
                <Button
                  type="button"
                  onClick={copyVerifiedApiKey}
                  className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]"
                >
                  <IconCopy data-icon="inline-start" aria-hidden="true" />
                  Copy API key
                </Button>
              </div>
            </div>
          ) : (
            <form onSubmit={verifyCopyCode} className="flex w-full flex-col gap-4 px-6 pt-5 pb-6">
              <p role="status" className="min-h-5 text-xs text-muted-foreground">
                {sendingCopyCode ? "Sending verification code..." : copyCodeStatus}
              </p>
              <div className="flex flex-col gap-2">
                <Label htmlFor="api-key-copy-code" className="text-[13px] leading-4 font-medium">
                  Verification code
                </Label>
                <Input
                  id="api-key-copy-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  value={copyCode}
                  onChange={(event) => setCopyCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
                  placeholder="000000"
                  required
                  autoFocus
                  className="h-10 rounded-[10px] bg-muted/40 px-3 text-center text-base tracking-[0.3em]"
                />
              </div>
              {copyError && <p role="alert" className="text-sm text-destructive">{copyError}</p>}
              <div className="flex flex-col-reverse gap-2 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={sendingCopyCode || verifyingCopyCode}
                  onClick={() => copyVerificationKey && sendCopyVerificationCode(copyVerificationKey)}
                  className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]"
                >
                  Resend code
                </Button>
                <Button
                  type="submit"
                  disabled={sendingCopyCode || verifyingCopyCode || copyCode.length !== 6}
                  className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]"
                >
                  {verifyingCopyCode ? "Verifying..." : "Verify code"}
                </Button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={keyToRevoke !== null} onOpenChange={closeRevokeDialog}>
        <DialogContent
          showCloseButton={false}
          className="w-full max-w-[calc(100%-2rem)] rounded-2xl border border-border bg-card p-5 text-foreground sm:max-w-sm"
        >
          <DialogHeader className="gap-3">
            <div className="flex items-start justify-between gap-3">
              <DialogTitle className="flex items-center gap-2 text-base text-destructive">
                <IconAlertTriangle aria-hidden="true" />
                Are you absolutely sure?
              </DialogTitle>
              <DialogClose asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label="Close revoke confirmation"
                  disabled={revokingId !== null}
                  className="size-8 shrink-0 cursor-pointer text-muted-foreground"
                >
                  <IconX aria-hidden="true" />
                </Button>
              </DialogClose>
            </div>
            <DialogDescription className="flex flex-col gap-3 text-sm leading-6">
              <span>
                This will permanently revoke the API key{" "}
                <strong className="text-foreground">{keyToRevoke?.name}</strong>. Any application using it will lose access.
              </span>
              <span>
                To confirm, type{" "}
                <code className="break-all rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-foreground">
                  {keyToRevoke?.name}
                </code>{" "}
                below:
              </span>
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={revokeApiKey} className="mt-4 flex flex-col gap-4">
            <Label htmlFor="api-key-revoke-confirmation" className="sr-only">
              Type the API key name to confirm revocation
            </Label>
            <Input
              id="api-key-revoke-confirmation"
              value={revokeConfirmation}
              onChange={(event) => setRevokeConfirmation(event.target.value)}
              placeholder={keyToRevoke?.name}
              autoComplete="off"
              disabled={revokingId !== null}
              className="h-10 rounded-[10px] bg-muted/40 px-3 text-sm"
            />
            {revokeError && <p role="alert" className="text-sm text-destructive">{revokeError}</p>}
            <DialogFooter className="border-t border-border pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={revokingId !== null}
                onClick={() => closeRevokeDialog(false)}
                className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={revokeConfirmation !== keyToRevoke?.name || revokingId !== null}
                className="h-9 cursor-pointer rounded-[10px] px-3.5 text-[13px]"
              >
                {revokingId ? "Revoking..." : "I understand, revoke API key"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
