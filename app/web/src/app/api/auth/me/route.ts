import { NextResponse } from "next/server";
import { UserRepository } from "db";
import { requireAuth } from "@/lib/auth-guard";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth(request);
    if (!auth.authorized) return auth.response;

    const organizations = await UserRepository.getUserOrganizations(auth.user.id);
    return NextResponse.json({
      email: auth.user.email,
      orgs: organizations.map(({ id, name }) => ({ id, name })),
    });
  } catch (error) {
    console.error("Failed to verify API authentication:", error);
    return NextResponse.json(
      { error: "Could not verify API authentication" },
      { status: 500 },
    );
  }
}
