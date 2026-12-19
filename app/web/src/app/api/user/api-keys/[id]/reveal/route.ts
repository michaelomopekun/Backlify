import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiKeyRepository } from "db";
import { getCurrentUser } from "@/lib/current-user";
import { verifyApiKeyRevealOtp } from "@/lib/api-key-reveal";
import { decryptApiKeyToken } from "@/lib/api-key-token";

export const dynamic = "force-dynamic";

const verificationSchema = z.object({
  code: z.string().regex(/^\d{6}$/, "Enter the 6-digit verification code."),
}).strict();

export async function POST(
  request: Request,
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

    const parsedBody = verificationSchema.safeParse(await request.json().catch(() => null));
    if (!parsedBody.success) {
      return NextResponse.json(
        { error: parsedBody.error.issues[0]?.message || "Invalid verification code." },
        { status: 400 },
      );
    }

    const verification = await verifyApiKeyRevealOtp(user.id, id, parsedBody.data.code);
    if (verification !== "verified") {
      const error = verification === "locked"
        ? "Too many incorrect codes. Request a new verification code."
        : verification === "expired"
          ? "The verification code expired. Request a new one."
          : "The verification code is incorrect.";
      return NextResponse.json({ error }, { status: verification === "locked" ? 429 : 400 });
    }

    const activeApiKey = await ApiKeyRepository.findActiveForReveal(id, user.id);
    if (!activeApiKey?.tokenEncrypted) {
      return NextResponse.json({ error: "API key not found" }, { status: 404 });
    }

    const token = decryptApiKeyToken(activeApiKey.tokenEncrypted, id, user.id);
    return NextResponse.json({ token }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    console.error("Failed to reveal API key:", error);
    return NextResponse.json(
      { error: "Could not verify or retrieve the API key." },
      { status: 500 },
    );
  }
}
