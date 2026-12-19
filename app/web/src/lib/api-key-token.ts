import { createHash, randomBytes } from "node:crypto";
import type { ApiKeyPermission, ApiKeyPermissions } from "db";

export const API_KEY_PREFIX = "bk_live_";

export interface ApiKeyPermissionRequirement {
  resource: keyof ApiKeyPermissions;
  action: Exclude<ApiKeyPermission, "none">;
}

export function createApiKeyToken(): string {
  return `${API_KEY_PREFIX}${randomBytes(32).toString("base64url")}`;
}

export function hashApiKeyToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function getApiKeyRequirement(
  request: Request,
  resourceOverride?: ApiKeyPermissionRequirement["resource"],
): ApiKeyPermissionRequirement | null | undefined {
  const { pathname } = new URL(request.url);
  const method = request.method.toUpperCase();

  if (resourceOverride) {
    return {
      resource: resourceOverride,
      action: method === "GET" ? "read" : "write",
    };
  }

  if (pathname === "/api/auth/me" && method === "GET") return null;
  if (pathname === "/api/projects" && method === "GET") return null;

  if (
    pathname === "/api/backups" ||
    /^\/api\/backups\/[^/]+(?:\/download)?$/.test(pathname) ||
    /^\/api\/projects\/[^/]+\/backups$/.test(pathname) ||
    pathname === "/api/schedules"
  ) {
    return {
      resource: "backups",
      action: method === "GET" ? "read" : "write",
    };
  }

  if (pathname === "/api/restores" || /^\/api\/restores\/[^/]+$/.test(pathname)) {
    return {
      resource: "restores",
      action: method === "GET" ? "read" : "write",
    };
  }

  if (pathname === "/api/dr-drills" || pathname.startsWith("/api/dr-drills/")) {
    return {
      resource: "drDrills",
      action: method === "GET" ? "read" : "write",
    };
  }

  return undefined;
}

export function allowsApiKeyPermission(
  permissions: ApiKeyPermissions,
  requirement: ApiKeyPermissionRequirement,
): boolean {
  const permission = permissions[requirement.resource];
  return permission === "write" || (permission === "read" && requirement.action === "read");
}
