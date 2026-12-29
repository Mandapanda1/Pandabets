import { NextRequest, NextResponse } from "next/server";
import { PrismaClient, Prisma } from "@prisma/client";
import { getCorsHeaders, optionsResponse } from "@/lib/cors";
import { getAuthenticatedUserId } from "@/lib/auth";

const prisma = new PrismaClient();

export async function OPTIONS(req: NextRequest) {
  return optionsResponse(req);
}

export async function POST(req: NextRequest) {
  const headers = getCorsHeaders(req);

  try {
    const userId = getAuthenticatedUserId(req);
    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized — please sign in first" },
        { status: 401, headers }
      );
    }

    const { matchId, market, stake, idempotencyKey } = await req.json();
    if (!matchId || !market || !idempotencyKey) {
      return NextResponse.json(
        { error: "matchId, market, and idempotencyKey are required" },
        { status: 400, headers }
      );
    }

    const stakeDec = new Prisma.Decimal(stake);
    if (!stakeDec.isFinite() || stakeDec.lte(0)) {
      return NextResponse.json(
        { error: "Stake must be greater than 0" },
        { status: 400, headers }
      );
    }

    const result = await prisma.$transaction(async (tx) => {
      const existing = await tx.ledgerEntry.findUnique({
        where: { referenceId: String(idempotencyKey) },
      });
      if (existing) return { duplicate: true as const };

      const match = await tx.match.findUnique({ where: { id: String(matchId) } });
      if (!match) throw new Error("MATCH_NOT_FOUND");

      const oddMap: Record<string, Prisma.Decimal> = {
        "1": match.homeOdd,
        X: match.drawOdd,
        "2": match.awayOdd,
        "O2.5": match.over25Odd,
        BTTS: match.bttsYesOdd,
      };

      const lockedOdd = oddMap[String(market)];
      if (!lockedOdd) throw new Error("INVALID_MARKET");

      const debited = await tx.wallet.updateMany({
        where: { userId, balance: { gte: stakeDec } },
        data: { balance: { decrement: stakeDec } },
      });
      if (debited.count === 0) throw new Error("INSUFFICIENT_BALANCE");

      await tx.ledgerEntry.create({
        data: {
          userId,
          type: "BET_STAKE",
          amount: stakeDec.negated(),
          referenceId: String(idempotencyKey),
          note: `Football bet: ${match.homeTeam} vs ${match.awayTeam} (${market})`,
        },
      });

      const bet = await tx.bet.create({
        data: {
          userId,
          matchId: match.id,
          market: String(market),
          lockedOdd,
          stake: stakeDec,
          potentialPayout: stakeDec.mul(lockedOdd),
        },
      });

      return { duplicate: false as const, bet };
    });

    if (result.duplicate) {
      return NextResponse.json({ message: "Duplicate bet ignored" }, { status: 200, headers });
    }
    return NextResponse.json({ bet: result.bet }, { status: 201, headers });
  } catch (err: any) {
    if (err?.message === "INSUFFICIENT_BALANCE") {
      return NextResponse.json({ error: "Insufficient wallet balance" }, { status: 409, headers });
    }
    if (err?.message === "MATCH_NOT_FOUND") {
      return NextResponse.json({ error: "Match not found" }, { status: 404, headers });
    }
    if (err?.message === "INVALID_MARKET") {
      return NextResponse.json({ error: "Unsupported football market" }, { status: 400, headers });
    }
    return NextResponse.json({ error: "Failed to place bet" }, { status: 500, headers });
  }
}
