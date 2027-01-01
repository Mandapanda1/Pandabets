import { NextResponse } from "next/server";

const ALLOWED_ORIGIN =
  process.env.BLOGGER_ORIGIN || "https://pandajobet.blogspot.com";

export function corsHeaders(origin?: string | null) {
  const allowOrigin =
    origin && origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN;
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Vary": "Origin",
  };
}

export function preflightResponse(origin?: string | null) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(origin),
  });
}
