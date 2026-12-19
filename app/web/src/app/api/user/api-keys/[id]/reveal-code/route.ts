import { NextResponse } from "next/server";
import { ApiKeyRepository } from "db";
import { getCurrentUser } from "@/lib/current-user";
import { sendApiKeyRevealOtp } from "@/lib/api-key-reveal";

export const dynamic = "force-dynamic";

export async function POST(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const apiKey = await ApiKeyRepository.findActiveForReveal(id, user.id);
    if (!apiKey) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }
    if (!apiKey.tokenEncrypted) {
      return NextResponse.json(
        { error: "This key cannot be copied. Create a replacement key to enable secure copying." },
        { status: 409 },
      );
    }
    if (!user.email || user.email === "user@backlify.dev") {
      return NextResponse.json(
        { error: "A verified account email is required to copy this API key." },
        { status: 400 },
      );
    }

    const result = await sendApiKeyRevealOtp(user.id, user.email, id);
    if (result.cooldownSeconds !== null) {
      return NextResponse.json(
        {
          error: `Wait ${result.cooldownSeconds} seconds before requesting another code.`,
          cooldownSeconds: result.cooldownSeconds,
        },
        { status: 429 },
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to send API key verification code:", error);
    return NextResponse.json(
      { error: "Could not send a verification code. Check email delivery and try again." },
      { status: 500 },
    );
  }
}
