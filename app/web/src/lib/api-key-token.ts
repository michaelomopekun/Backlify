import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  hkdfSync,
  randomBytes,
} from "node:crypto";
import type { ApiKeyPermission, ApiKeyPermissions } from "db";

export const API_KEY_PREFIX = "bk_live_";
const ENCRYPTED_TOKEN_PREFIX = "enc:v1:";
const KEY_DERIVATION_SALT = Buffer.from("backlify-api-key-secrets-v1");

export interface ApiKeyPermissionRequirement {
  resource: keyof ApiKeyPermissions;
  action: Exclude<ApiKeyPermission, "none">;
}

function getApiKeyMasterKey(): Buffer {
  const keyHex = process.env.API_KEY_ENCRYPTION_KEY;
  if (!keyHex || !/^[\da-f]{64}$/i.test(keyHex)) {
    throw new Error(
      "API_KEY_ENCRYPTION_KEY must be configured as a 64-character hex string (32 bytes).",
    );
  }
  return Buffer.from(keyHex, "hex");
}

function deriveApiKeyKey(purpose: string): Buffer {
  return Buffer.from(
    hkdfSync(
      "sha256",
      getApiKeyMasterKey(),
      KEY_DERIVATION_SALT,
      Buffer.from(`backlify/api-key/${purpose}/v1`),
      32,
    ),
  );
}

function getApiKeyAad(apiKeyId: string, userId: string): Buffer {
  return Buffer.from(`backlify:api-key:${userId}:${apiKeyId}:v1`);
}

export function createApiKeyToken(): string {
  return `${API_KEY_PREFIX}${randomBytes(32).toString("base64url")}`;
}

export function hashApiKeyToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export function encryptApiKeyToken(
  token: string,
  apiKeyId: string,
  userId: string,
): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", deriveApiKeyKey("token-encryption"), iv);
  cipher.setAAD(getApiKeyAad(apiKeyId, userId));

  const ciphertext = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return `${ENCRYPTED_TOKEN_PREFIX}${iv.toString("hex")}:${cipher.getAuthTag().toString("hex")}:${ciphertext.toString("hex")}`;
}

export function decryptApiKeyToken(
  encryptedToken: string,
  apiKeyId: string,
  userId: string,
): string {
  const [prefix, version, ivHex, authTagHex, ciphertextHex, extra] = encryptedToken.split(":");
  if (
    prefix !== "enc" ||
    version !== "v1" ||
    ivHex?.length !== 24 ||
    authTagHex?.length !== 32 ||
    !ciphertextHex ||
    extra !== undefined ||
    !/^[\da-f]+$/i.test(ivHex) ||
    !/^[\da-f]+$/i.test(authTagHex) ||
    !/^[\da-f]+$/i.test(ciphertextHex)
  ) {
    throw new Error("Stored API key has an invalid encrypted format.");
  }

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      deriveApiKeyKey("token-encryption"),
      Buffer.from(ivHex, "hex"),
    );
    decipher.setAAD(getApiKeyAad(apiKeyId, userId));
    decipher.setAuthTag(Buffer.from(authTagHex, "hex"));

    return Buffer.concat([
      decipher.update(Buffer.from(ciphertextHex, "hex")),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new Error(
      "Could not decrypt the API key. Verify that API_KEY_ENCRYPTION_KEY has not changed.",
    );
  }
}

export function hashApiKeyRevealCode(
  userId: string,
  apiKeyId: string,
  code: string,
): string {
  return createHmac("sha256", deriveApiKeyKey("reveal-otp"))
    .update(`${userId}\0${apiKeyId}\0${code}`)
    .digest("hex");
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

  if (pathname === "/api/projects" || /^\/api\/projects\/[^/]+$/.test(pathname)) {
    return {
      resource: "projects",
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
  permissions: Partial<ApiKeyPermissions>,
  requirement: ApiKeyPermissionRequirement,
): boolean {
  const permission = permissions[requirement.resource];
  return permission === "write" || (permission === "read" && requirement.action === "read");
}
