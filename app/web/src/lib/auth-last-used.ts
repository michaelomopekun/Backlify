export type AuthMethod = "google" | "github" | "email";

export const LAST_AUTH_METHOD_COOKIE = "backlify_last_auth_method";
export const LAST_AUTH_METHOD_MAX_AGE = 60 * 60 * 24 * 365; // 1 year

const CALLBACK_PATH_REGEX = /^\/api\/auth\/callback\/([^/]+)\/?$/;
const SESSION_COOKIE_REGEX =
  /^(?:__Secure-)?authjs\.session-token(?:\.\d+)?=([^;]+)/;

/**
 * Maps a raw provider id or cookie value into a canonical UI auth method.
 */
export function normalizeAuthMethod(
  value: string | null | undefined
): AuthMethod | null {
  if (!value) return null;
  const normalized = value.trim().toLowerCase();
  if (normalized === "google") return "google";
  if (normalized === "github") return "github";
  if (normalized === "credentials" || normalized === "email") return "email";
  return null;
}

/**
 * Extracts the canonical auth method from a NextAuth callback pathname.
 */
export function extractCallbackProvider(pathname: string): AuthMethod | null {
  const match = pathname.match(CALLBACK_PATH_REGEX);
  return normalizeAuthMethod(match?.[1]);
}

/**
 * Checks whether NextAuth issued a non-empty, active session cookie on this response.
 */
export function hasIssuedSessionCookie(setCookieHeaders: string[]): boolean {
  return setCookieHeaders.some((header) => {
    const match = header.match(SESSION_COOKIE_REGEX);
    if (!match || !match[1]) return false;
    return !/;\s*max-age=0\b/i.test(header);
  });
}

/**
 * Builds the Set-Cookie header string for persisting the last used auth method.
 * Intentionally readable by client JS (no secrets stored) so SSR and client routing stay in sync.
 */
export function buildLastAuthCookieHeader(
  method: AuthMethod,
  isSecure: boolean
): string {
  const attributes = [
    `${LAST_AUTH_METHOD_COOKIE}=${method}`,
    "Path=/",
    `Max-Age=${LAST_AUTH_METHOD_MAX_AGE}`,
    "SameSite=Lax",
  ];
  if (isSecure) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}

/**
 * Reads the persisted last auth method from document.cookie in browser contexts.
 */
export function readClientLastAuthCookie(): AuthMethod | null {
  if (typeof document === "undefined") return null;
  const pairs = document.cookie ? document.cookie.split(";") : [];
  for (const pair of pairs) {
    const eqIndex = pair.indexOf("=");
    if (eqIndex === -1) continue;
    const key = pair.slice(0, eqIndex).trim();
    if (key === LAST_AUTH_METHOD_COOKIE) {
      const rawValue = decodeURIComponent(pair.slice(eqIndex + 1).trim());
      return normalizeAuthMethod(rawValue);
    }
  }
  return null;
}

/**
 * Persists the last auth method cookie in browser contexts.
 */
export function writeClientLastAuthCookie(method: AuthMethod): void {
  if (typeof document === "undefined" || typeof window === "undefined") return;
  const isSecure = window.location.protocol === "https:";
  document.cookie = buildLastAuthCookieHeader(method, isSecure);
}

