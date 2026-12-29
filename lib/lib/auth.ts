import { NextRequest } from "next/server";
import crypto from "crypto";

const SESSION_COOKIE = "fb_session";

function sign(payload: string, secret: string) {
  return crypto.createHmac("sha256", secret).update(payload).digest("hex");
}

export function getAuthenticatedUserId(req: NextRequest): string | null {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return null;

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [encoded, signature] = parts;
  const expected = sign(encoded, secret);

  const sigBuf = Buffer.from(signature, "utf8");
  const expBuf = Buffer.from(expected, "utf8");
  if (sigBuf.length !== expBuf.length) return null;
  if (!crypto.timingSafeEqual(sigBuf, expBuf)) return null;

  try {
    const data = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8"));
    if (!data?.userId || (data.exp && Date.now() > Number(data.exp))) {
      return null;
    }
    return String(data.userId);
  } catch {
    return null;
  }
}
