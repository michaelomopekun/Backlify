import { and, desc, eq, isNull, or, gt, sql } from "drizzle-orm";
import { db } from "../../client";
import { apiKeys, type ApiKeyPermissions } from "../../schema/api-key";

export interface CreateApiKeyParams {
  id: string;
  userId: string;
  name: string;
  tokenHash: string;
  tokenEncrypted: string;
  tokenPrefix: string;
  tokenSuffix: string;
  permissions: ApiKeyPermissions;
  expiresAt: Date | null;
}

export class ApiKeyRepository {
  static async listByUserId(userId: string) {
    return db
      .select({
        id: apiKeys.id,
        name: apiKeys.name,
        canReveal: sql<boolean>`${apiKeys.tokenEncrypted} IS NOT NULL`,
        tokenPrefix: apiKeys.tokenPrefix,
        tokenSuffix: apiKeys.tokenSuffix,
        permissions: apiKeys.permissions,
        createdAt: apiKeys.createdAt,
        expiresAt: apiKeys.expiresAt,
        lastUsedAt: apiKeys.lastUsedAt,
        revokedAt: apiKeys.revokedAt,
      })
      .from(apiKeys)
      .where(eq(apiKeys.userId, userId))
      .orderBy(desc(apiKeys.createdAt));
  }

  static async create(params: CreateApiKeyParams) {
    const [apiKey] = await db.insert(apiKeys).values(params).returning({
      id: apiKeys.id,
      name: apiKeys.name,
      tokenPrefix: apiKeys.tokenPrefix,
      tokenSuffix: apiKeys.tokenSuffix,
      permissions: apiKeys.permissions,
      createdAt: apiKeys.createdAt,
      expiresAt: apiKeys.expiresAt,
      lastUsedAt: apiKeys.lastUsedAt,
      revokedAt: apiKeys.revokedAt,
    });

    return apiKey;
  }

  static async findActiveByHash(tokenHash: string, now = new Date()) {
    const [apiKey] = await db
      .select()
      .from(apiKeys)
      .where(
        and(
          eq(apiKeys.tokenHash, tokenHash),
          isNull(apiKeys.revokedAt),
          or(isNull(apiKeys.expiresAt), gt(apiKeys.expiresAt, now)),
        ),
      )
      .limit(1);

    return apiKey || null;
  }

  static async findActiveForReveal(id: string, userId: string, now = new Date()) {
    const [apiKey] = await db
      .select({
        tokenEncrypted: apiKeys.tokenEncrypted,
      })
      .from(apiKeys)
      .where(
        and(
          eq(apiKeys.id, id),
          eq(apiKeys.userId, userId),
          isNull(apiKeys.revokedAt),
          or(isNull(apiKeys.expiresAt), gt(apiKeys.expiresAt, now)),
        ),
      )
      .limit(1);

    return apiKey || null;
  }

  static async updateLastUsed(id: string) {
    await db
      .update(apiKeys)
      .set({ lastUsedAt: new Date() })
      .where(eq(apiKeys.id, id));
  }

  static async revoke(id: string, userId: string) {
    const [apiKey] = await db
      .update(apiKeys)
      .set({ revokedAt: new Date(), tokenEncrypted: null })
      .where(
        and(
          eq(apiKeys.id, id),
          eq(apiKeys.userId, userId),
          isNull(apiKeys.revokedAt),
        ),
      )
      .returning({ id: apiKeys.id });

    return apiKey || null;
  }
}
