import { NextResponse } from "next/server";
import { ApiKeyRepository } from "db";
import { getCurrentUser } from "@/lib/current-user";

export const dynamic = "force-dynamic";

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const revoked = await ApiKeyRepository.revoke(id, user.id);
    if (!revoked) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to revoke API key:", error);
    return NextResponse.json(
      { error: "Could not revoke API key" },
      { status: 500 },
    );
  }
}
