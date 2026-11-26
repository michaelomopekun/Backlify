import { Suspense } from "react";
import { cookies } from "next/headers";
import { Metadata } from "next";
import { VercelAuthPreview } from "@/components/auth/vercel-auth-preview";
import {
  LAST_AUTH_METHOD_COOKIE,
  normalizeAuthMethod,
} from "@/lib/auth-last-used";

export const metadata: Metadata = {
  title: "Sign up - Backlify",
  description: "Create your Backlify account. Automated PostgreSQL backups and instant disaster recovery are just a sign-up away.",
};

export default async function SignupPage() {
  const cookieStore = await cookies();
  const lastUsedMethod = normalizeAuthMethod(
    cookieStore.get(LAST_AUTH_METHOD_COOKIE)?.value
  );

  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a]" />}>
      <VercelAuthPreview
        initialMode="signup"
        initialLastUsedMethod={lastUsedMethod}
      />
    </Suspense>
  );
}
