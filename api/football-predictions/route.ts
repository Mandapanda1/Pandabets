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

const FALLBACK_MATCHES = [
  {
    id: "954859",
    league: "Serie A",
    status: "upcoming",
    home: "Juventus",
    away: "Lazio",
    time: "Today 20:45",
    odds: { home: 1.73, draw: 3.85, away: 5.19 },
  },
  {
    id: "954858",
    league: "Premier League",
    status: "live",
    home: "Everton",
    away: "Chelsea",
    time: "LIVE 38'",
    odds: { home: 3.12, draw: 3.7, away: 2.28 },
  },
  {
    id: "954861",
    league: "Premier League",
    status: "upcoming",
    home: "Brentford",
    away: "Liverpool",
    time: "Tomorrow 18:00",
    odds: { home: 2.49, draw: 3.64, away: 2.83 },
  },
];

export async function OPTIONS(req: NextRequest) {
  return new NextResponse(null, {
    status: 204,
    headers: corsHeaders(req.headers.get("origin")),
  });
}

export async function GET(req: NextRequest) {
  const headers = {
    ...corsHeaders(req.headers.get("origin")),
    "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
  };

  const apiKey = process.env.ODDS_API_KEY;
  if (!apiKey) {
    return NextResponse.json(
      { source: "fallback", updatedAt: new Date().toISOString(), matches: FALLBACK_MATCHES },
      { status: 200, headers }
    );
  }

  try {
    const sportKey = process.env.FOOTBALL_SPORT_KEY || "soccer_epl";
    const url = `https://api.the-odds-api.com/v4/sports/${encodeURIComponent(sportKey)}/odds?apiKey=${encodeURIComponent(apiKey)}&regions=eu&markets=h2h&oddsFormat=decimal`;
    const res = await fetch(url, { next: { revalidate: 60 } });
    if (!res.ok) {
      return NextResponse.json(
        { source: "fallback", updatedAt: new Date().toISOString(), matches: FALLBACK_MATCHES },
        { status: 200, headers }
      );
    }

    const raw = await res.json();
    const matches = Array.isArray(raw)
      ? raw.slice(0, 12).map((ev: any) => {
          const outcomes = ev?.bookmakers?.[0]?.markets?.[0]?.outcomes || [];
          const findOdd = (name: string) =>
            outcomes.find((o: any) => o.name === name)?.price ?? 2.0;
          return {
            id: String(ev.id),
            league: "Premier League",
            status: "upcoming",
            home: ev.home_team,
            away: ev.away_team,
            time: new Date(ev.commence_time).toLocaleString("en-GB", {
              day: "2-digit",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            }),
            odds: {
              home: findOdd(ev.home_team),
              draw: findOdd("Draw"),
              away: findOdd(ev.away_team),
            },
          };
        })
      : FALLBACK_MATCHES;

    return NextResponse.json(
      {
        source: "live",
        updatedAt: new Date().toISOString(),
        matches: matches.length ? matches : FALLBACK_MATCHES,
      },
      { status: 200, headers }
    );
  } catch {
    return NextResponse.json(
      { source: "fallback", updatedAt: new Date().toISOString(), matches: FALLBACK_MATCHES },
      { status: 200, headers }
    );
  }
}
