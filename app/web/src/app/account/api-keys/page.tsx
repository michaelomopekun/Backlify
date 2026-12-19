import { ApiKeyRepository, OrganizationRepository } from "db";
import { requireCurrentUser } from "@/lib/current-user";
import { ApiKeysPageClient } from "@/components/settings/api-keys-page-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "API Keys | Backlify",
  description: "Create and manage API keys for your Backlify account.",
};

export default async function AccountApiKeysPage() {
  const user = await requireCurrentUser();
  const [apiKeys, billing] = await Promise.all([
    ApiKeyRepository.listByUserId(user.id),
    OrganizationRepository.getBillingAccountContext(user.id),
  ]);

  return (
    <ApiKeysPageClient
      isPro={billing.isPro}
      initialApiKeys={apiKeys.map((apiKey) => ({
        ...apiKey,
        createdAt: apiKey.createdAt.toISOString(),
        expiresAt: apiKey.expiresAt?.toISOString() ?? null,
        lastUsedAt: apiKey.lastUsedAt?.toISOString() ?? null,
        revokedAt: apiKey.revokedAt?.toISOString() ?? null,
      }))}
    />
  );
}
