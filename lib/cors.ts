import { NextRequest, NextResponse } from "next/server";

export function getCorsHeaders(req: NextRequest) {
  const allowedOrigin = process.env.BLOGGER_ORIGIN ?? "";
  const requestOrigin = req.headers.get("origin") ?? "";

  const origin =
    allowedOrigin && requestOrigin === allowedOrigin
      ? requestOrigin
      : allowedOrigin || "*";

  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Access-Control-Allow-Credentials": "true",
    Vary: "Origin",
  };
}

export function optionsResponse(req: NextRequest) {
  return new NextResponse(null, { status: 204, headers: getCorsHeaders(req) });
}
