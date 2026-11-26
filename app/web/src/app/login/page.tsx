import { Suspense } from "react";
import { cookies } from "next/headers";
import { Metadata } from "next";
import { VercelAuthPreview } from "@/components/auth/vercel-auth-preview";
import {
  LAST_AUTH_METHOD_COOKIE,
  normalizeAuthMethod,
} from "@/lib/auth-last-used";

export const metadata: Metadata = {
  title: "Log in - Backlify",
  description: "Sign in to your Backlify account to access your automated PostgreSQL disaster recovery and backup management.",
};

export default async function LoginPage() {
  const cookieStore = await cookies();
  const lastUsedMethod = normalizeAuthMethod(
    cookieStore.get(LAST_AUTH_METHOD_COOKIE)?.value
  );

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <VercelAuthPreview
        initialMode="login"
        initialLastUsedMethod={lastUsedMethod}
      />
    </Suspense>
  );
}
