import { randomInt } from "node:crypto";
import { Resend } from "resend";
import { redis } from "shared/config/redis";
import { hashApiKeyRevealCode } from "@/lib/api-key-token";

const CODE_TTL_SECONDS = 10 * 60;
const SEND_COOLDOWN_SECONDS = 60;
const MAX_ATTEMPTS = 5;

const VERIFY_CODE_SCRIPT = `
local raw = redis.call("GET", KEYS[1])
if not raw then
  return {0, "expired"}
end

local challenge = cjson.decode(raw)
local maxAttempts = tonumber(ARGV[2])
if challenge.attempts >= maxAttempts then
  redis.call("DEL", KEYS[1])
  return {0, "locked"}
end

challenge.attempts = challenge.attempts + 1
if challenge.codeHash ~= ARGV[1] then
  if challenge.attempts >= maxAttempts then
    redis.call("DEL", KEYS[1])
    return {0, "locked"}
  end

  local ttl = redis.call("TTL", KEYS[1])
  if ttl <= 0 then
    redis.call("DEL", KEYS[1])
    return {0, "expired"}
  end
  redis.call("SET", KEYS[1], cjson.encode(challenge), "EX", ttl)
  return {0, "invalid"}
end

redis.call("DEL", KEYS[1])
return {1, "verified"}
`;

function challengeKey(userId: string, apiKeyId: string): string {
  return `api-key-reveal:otp:${userId}:${apiKeyId}`;
}

function cooldownKey(userId: string): string {
  return `api-key-reveal:cooldown:${userId}`;
}

export async function sendApiKeyRevealOtp(
  userId: string,
  email: string,
  apiKeyId: string,
): Promise<{ cooldownSeconds: number | null }> {
  const activeCooldown = await redis.set(
    cooldownKey(userId),
    "1",
    "EX",
    SEND_COOLDOWN_SECONDS,
    "NX",
  );
  if (activeCooldown !== "OK") {
    const remaining = await redis.ttl(cooldownKey(userId));
    return { cooldownSeconds: Math.max(remaining, 1) };
  }

  const code = randomInt(100_000, 1_000_000).toString();
  const key = challengeKey(userId, apiKeyId);
  const challenge = {
    codeHash: hashApiKeyRevealCode(userId, apiKeyId, code),
    attempts: 0,
  };

  try {
    await redis.set(key, JSON.stringify(challenge), "EX", CODE_TTL_SECONDS);

    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      throw new Error("Email delivery is not configured.");
    }

    const resend = new Resend(resendApiKey);
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || "Backlify <onboarding@resend.dev>",
      to: email,
      subject: "Verify access to your Backlify API key",
      text: `Your verification code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
    });

    if (result.error) {
      throw new Error("Could not send the verification email.");
    }
  } catch (error) {
    try {
      await redis.del(key, cooldownKey(userId));
    } catch (cleanupError) {
      console.error("Failed to clear API key verification state:", cleanupError);
    }
    throw error;
  }

  return { cooldownSeconds: null };
}

export async function verifyApiKeyRevealOtp(
  userId: string,
  apiKeyId: string,
  code: string,
): Promise<"verified" | "invalid" | "expired" | "locked"> {
  const result = await redis.eval(
    VERIFY_CODE_SCRIPT,
    1,
    challengeKey(userId, apiKeyId),
    hashApiKeyRevealCode(userId, apiKeyId, code),
    MAX_ATTEMPTS.toString(),
  );

  if (
    !Array.isArray(result) ||
    (typeof result[0] !== "number" && typeof result[0] !== "string") ||
    typeof result[1] !== "string"
  ) {
    throw new Error("Unexpected verification response from Redis.");
  }

  if (Number(result[0]) === 1 && result[1] === "verified") return "verified";
  if (result[1] === "invalid") return "invalid";
  if (result[1] === "locked") return "locked";
  return "expired";
}
