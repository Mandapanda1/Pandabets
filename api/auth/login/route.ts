import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";

const ALLOWED_ORIGIN =
  process.env.BLOGGER_ORIGIN || "https://pandajabet.blogspot.com";

function corsHeaders(origin?: string | null) {
  const allowOrigin =
    origin && origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

function signToken(payload: Record<string, unknown>) {
  const secret = process.env.AUTH_SECRET || "dev-secret-change-me";
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const sig = crypto
    .createHmac("sha256", secret)
    .update(body)
    .digest("base64url");
  return `${body}.${sig}`;
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

export async function POST(req: NextRequest) {
  const headers = corsHeaders(req.headers.get("origin"));
  try {
    const body = await req.json();
    const email = String(body?.email || "").trim().toLowerCase();
    const password = String(body?.password || "");

    if (!email || !password) {
      return NextResponse.json(
        { error: "Email and password are required" },
        { status: 400, headers }
      );
    }

    const user = {
      id: crypto.createHash("sha256").update(email).digest("hex").slice(0, 12),
      email,
      name: String(body?.name || email.split("@")[0]),
    };

    const token = signToken({
      sub: user.id,
      email: user.email,
      exp: Date.now() + 1000 * 60 * 60 * 24 * 7,
    });

    return NextResponse.json({ user, token }, { status: 200, headers });
  } catch {
    return NextResponse.json(
      { error: "Authentication failed" },
      { status: 500, headers }
    );
  }
}
