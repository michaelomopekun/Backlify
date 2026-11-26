import { NextRequest } from "next/server";
import { handlers } from "@/auth";
import {
  buildLastAuthCookieHeader,
  extractCallbackProvider,
  hasIssuedSessionCookie,
} from "@/lib/auth-last-used";

export const dynamic = "force-dynamic";

async function withLastUsedAuthCookie(
  req: NextRequest,
  handler: (req: NextRequest) => Promise<Response>
): Promise<Response> {
  const response = await handler(req);
  const authMethod = extractCallbackProvider(req.nextUrl.pathname);
  if (!authMethod) return response;

  const setCookies = response.headers.getSetCookie();
  if (!hasIssuedSessionCookie(setCookies)) return response;

  // Clone headers so redirect/core responses with immutable Headers remain safe to append to
  const headers = new Headers(response.headers);
  const forwardedProto = req.headers.get("x-forwarded-proto");
  const isSecure =
    req.nextUrl.protocol === "https:" ||
    forwardedProto?.split(",")[0]?.trim().toLowerCase() === "https";

  headers.append("Set-Cookie", buildLastAuthCookieHeader(authMethod, isSecure));

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

export function GET(req: NextRequest) {
  return withLastUsedAuthCookie(req, handlers.GET);
}

export function POST(req: NextRequest) {
  return withLastUsedAuthCookie(req, handlers.POST);
}
