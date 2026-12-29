import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiKeyRepository, OrganizationRepository } from "db";
import type { ApiKeyPermissions } from "db";
import { getCurrentUser } from "@/lib/current-user";
import {
  API_KEY_PREFIX,
  createApiKeyToken,
  encryptApiKeyToken,
  hashApiKeyToken,
} from "@/lib/api-key-token";

export const dynamic = "force-dynamic";

const permissionSchema = z.enum(["none", "read", "write"]);
const createApiKeySchema = z.object({
  name: z.string().trim().min(1, "Enter a name for this API key").max(100),
  permissions: z.object({
    projects: permissionSchema.default("none"),
    backups: permissionSchema,
    restores: permissionSchema,
    drDrills: permissionSchema,
  }).strict(),
  expiresIn: z.enum(["7d", "30d", "90d", "never"]).default("90d"),
}).strict();

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const apiKeys = await ApiKeyRepository.listByUserId(user.id);
    return NextResponse.json({
      apiKeys: apiKeys.map((apiKey) => ({
        ...apiKey,
        permissions: {
          ...apiKey.permissions,
          projects: apiKey.permissions.projects ?? "none",
        },
      })),
    });
  } catch (error) {
    console.error("Failed to list API keys:", error);
    return NextResponse.json(
      { error: "Could not load API keys" },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const input = createApiKeySchema.safeParse(await request.json().catch(() => null));
    if (!input.success) {
      return NextResponse.json(
        { error: input.error.issues[0]?.message || "Invalid API key settings" },
        { status: 400 },
      );
    }

    const requiresPro =
      input.data.expiresIn === "never" || input.data.permissions.drDrills !== "none";
    if (requiresPro) {
      const billing = await OrganizationRepository.getBillingAccountContext(user.id);
      if (!billing.isPro) {
        return NextResponse.json(
          { error: "Never-expiring keys and DR drill access require a Pro plan." },
          { status: 403 },
        );
      }
    }

    const id = `key_${randomUUID().replace(/-/g, "")}`;
    const token = createApiKeyToken();
    const expiresAt = input.data.expiresIn === "never"
      ? null
      : new Date(Date.now() + Number.parseInt(input.data.expiresIn, 10) * 24 * 60 * 60 * 1000);
    const permissions: ApiKeyPermissions = input.data.permissions;
    const apiKey = await ApiKeyRepository.create({
      id,
      userId: user.id,
      name: input.data.name,
      tokenHash: hashApiKeyToken(token),
      tokenEncrypted: encryptApiKeyToken(token, id, user.id),
      tokenPrefix: API_KEY_PREFIX,
      tokenSuffix: token.slice(-4),
      permissions,
      expiresAt,
    });

    return NextResponse.json(
      { apiKey: { ...apiKey, canReveal: true, token } },
      { status: 201, headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Failed to create API key:", error);
    return NextResponse.json(
      {
        error: error instanceof Error && error.message.includes("API_KEY_ENCRYPTION_KEY")
          ? error.message
          : "Could not create API key",
      },
      { status: 500 },
    );
  }
}
