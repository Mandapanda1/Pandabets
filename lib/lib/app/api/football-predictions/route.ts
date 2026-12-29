import { NextRequest, NextResponse } from "next/server";
import { getCorsHeaders, optionsResponse } from "@/lib/cors";

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req);
}

const SAMPLE = [
  {
    id: "epl-1",
    league: "Premier League",
    home: "Arsenal",
    away: "Chelsea",
    time: "Today 20:00 EAT",
    odds: { "1": 1.92, X: 3.55, "2": 4.05, "O2.5": 1.78, BTTS: 1.72 },
  },
  {
    id: "laliga-1",
    league: "La Liga",
    home: "Real Madrid",
    away: "Atletico Madrid",
    time: "Today 22:00 EAT",
    odds: { "1": 2.05, X: 3.35, "2": 3.7, "O2.5": 1.92, BTTS: 1.82 },
  },
];

export async function GET(req: NextRequest) {
  const headers = getCorsHeaders(req);
  const apiKey = process.env.ODDS_API_KEY;

  if (!apiKey) {
    return NextResponse.json({ source: "mock", matches: SAMPLE }, { headers });
  }

  try {
    const sport = process.env.FOOTBALL_SPORT_KEY ?? "soccer_epl";
    const url = `https://api.the-odds-api.com/v4/sports/${sport}/odds/?apiKey=${apiKey}&regions=eu&markets=h2h,totals&oddsFormat=decimal`;
    const res = await fetch(url, { next: { revalidate: 30 } });
    if (!res.ok) {
      return NextResponse.json({ source: "fallback", matches: SAMPLE }, { headers });
    }

    const raw = await res.json();
    const matches = (Array.isArray(raw) ? raw : []).slice(0, 12).map((item: any) => {
      const book = item?.bookmakers?.[0];
      const h2h = book?.markets?.find((m: any) => m.key === "h2h")?.outcomes ?? [];
      const totals = book?.markets?.find((m: any) => m.key === "totals")?.outcomes ?? [];

      const home = Number(h2h.find((o: any) => o.name === item.home_team)?.price ?? 2.0);
      const draw = Number(h2h.find((o: any) => o.name === "Draw")?.price ?? 3.4);
      const away = Number(h2h.find((o: any) => o.name === item.away_team)?.price ?? 3.2);
      const over25 = Number(totals.find((o: any) => o.name === "Over")?.price ?? 1.85);

      return {
        id: String(item.id),
        league: String(item.sport_title ?? "Football"),
        home: String(item.home_team ?? "Home"),
        away: String(item.away_team ?? "Away"),
        time: item.commence_time
          ? new Date(item.commence_time).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "Upcoming",
        odds: { "1": home, X: draw, "2": away, "O2.5": over25, BTTS: 1.78 },
      };
    });

    return NextResponse.json(
      { source: "live-football-api", matches: matches.length ? matches : SAMPLE },
      { headers }
    );
  } catch {
    return NextResponse.json({ source: "fallback", matches: SAMPLE }, { headers });
  }
}
