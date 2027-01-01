import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ALLOWED_ORIGIN =
  process.env.BLOGGER_ORIGIN || "https://pandajobet.blogspot.com";

function headersFor(origin?: string | null) {
  return {
    "Access-Control-Allow-Origin":
      origin === ALLOWED_ORIGIN ? origin : ALLOWED_ORIGIN,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization",
    "Cache-Control": "no-store",
    Vary: "Origin",
  };
}

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: headersFor(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  return NextResponse.json(
    {
      ok: true,
      source: "fallback",
      updatedAt: new Date().toISOString(),
      matches: [
        {
          id: "954859",
          league: "Premier League",
          status: "upcoming",
          home: "Manchester City",
          away: "Chelsea",
          time: "Today 20:00",
          odds: { home: 1.72, draw: 3.9, away: 4.8 },
        },
      ],
    },
    {
      status: 200,
      headers: headersFor(req.headers.get("origin")),
    }
  );
}
