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
    const emailHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1.0" />
          <style>
            @media only screen and (max-width: 480px) {
              .email-table {
                padding: 20px 16px !important;
                margin: 20px auto !important;
              }
              .otp-code {
                font-size: 24px !important;
                letter-spacing: 6px !important;
                padding-left: 6px !important;
              }
              .otp-cell {
                padding: 16px 12px !important;
              }
            }
          </style>
        </head>
        <body style="background-color: #ffffff; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #000000;">
          <table class="email-table" align="center" border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 520px; margin: 40px auto; padding: 20px 24px;">
            <tr>
              <td align="left" style="padding-bottom: 28px;">
                <img src="https://backlify.space/backlify-logo-wrapped.png" width="42" height="42" alt="Backlify" style="display: block; border: 0;" />
              </td>
            </tr>
            <tr>
              <td align="left">
                <h1 style="font-size: 24px; font-weight: 700; color: #000000; margin: 0 0 20px; letter-spacing: -0.4px;">
                  Verify access to your Backlify API key
                </h1>
                <p style="font-size: 14px; color: #222222; margin: 0 0 12px; line-height: 1.5;">
                  Hi there,
                </p>
                <p style="font-size: 14px; color: #444444; margin: 0 0 28px; line-height: 1.5;">
                  Use this verification code to confirm your request to view an API key.
                </p>
              </td>
            </tr>
            <tr>
              <td class="otp-cell" align="center" style="background-color: #f4f4f5; border-radius: 8px; padding: 20px 16px; text-align: center;">
                <span class="otp-code" style="font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, Courier, monospace; font-size: 26px; font-weight: 700; letter-spacing: 8px; color: #000000; text-align: center; white-space: nowrap !important; word-break: keep-all !important; display: inline-block; padding-left: 8px; line-height: 1.2;">
                  ${code}
                </span>
              </td>
            </tr>
            <tr>
              <td align="left" style="padding-top: 24px; padding-bottom: 28px;">
                <p style="font-size: 13px; color: #666666; margin: 0; line-height: 1.5;">
                  This code expires in 10 minutes. Never share it with anyone.
                </p>
              </td>
            </tr>
            <tr>
              <td style="border-top: 1px solid #eaeaea; padding-top: 24px;">
                <p style="font-size: 12px; color: #888888; line-height: 1.6; margin: 0 0 14px;">
                  If you didn't request this, ignore this email. Backlify will never ask for this code by phone, chat, or email. For help, visit our <a href="https://backlify.space" style="color: #666666; text-decoration: underline;">Help page</a>.
                </p>
                <p style="font-size: 12px; color: #999999; line-height: 1.6; margin: 0;">
                  Copyright © 2026 Backlify Inc. All rights reserved.<br />
                  <a href="https://backlify.space" style="color: #999999; text-decoration: underline;">https://backlify.space</a>
                </p>
              </td>
            </tr>
          </table>
        </body>
      </html>
    `;
    const result = await resend.emails.send({
      from: process.env.EMAIL_FROM || "Backlify <onboarding@resend.dev>",
      to: email,
      subject: "Verify access to your Backlify API key",
      text: `Your verification code is ${code}. It expires in 10 minutes. If you did not request this, you can ignore this email.`,
      html: emailHtml,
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
