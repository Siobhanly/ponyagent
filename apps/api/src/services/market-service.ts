import { BetStatus, MarketOutcome, MarketStatus, MarketSide, prisma } from "@ponymarket/db";
import { computeOddsSnapshot, type OracleCandidate } from "@ponymarket/shared";
import { cacheMarketOdds } from "./redis";
import { logger } from "../utils/logger";

function payoutForWinningBet(
  amount: bigint,
  winningPool: bigint,
  losingPool: bigint
): bigint {
  if (winningPool === 0n) {
    return amount;
  }
  const share = (amount * losingPool) / winningPool;
  return amount + share;
}

export async function createMarketFromCandidate(
  candidate: OracleCandidate
): Promise<void> {
  const existing = await prisma.market.findFirst({
    where: {
      title: candidate.title,
      status: MarketStatus.OPEN
    }
  });

  if (existing) {
    return;
  }

  await prisma.market.create({
    data: {
      title: candidate.title,
      resolutionCriteria: candidate.resolutionCriteria,
      sourceUrl: candidate.sourceUrl,
      closesAt: candidate.closesAt,
      tags: candidate.tags
    }
  });
}

export async function listMarkets(status?: MarketStatus) {
  return prisma.market.findMany({
    where: status ? { status } : undefined,
    orderBy: { createdAt: "desc" }
  });
}

export async function placeAgentBet(input: {
  marketId: string;
  agentId: string;
  side: MarketSide;
  amount: bigint;
  rationale: string;
  confidenceBps: number;
}) {
  const result = await prisma.$transaction(
    async (tx) => {
      const market = await tx.market.findUnique({
        where: { id: input.marketId }
      });
      if (!market || market.status !== MarketStatus.OPEN) {
        throw new Error("Market is not open");
      }
      if (market.closesAt.getTime() <= Date.now()) {
        throw new Error("Market already closed for new bets");
      }

      const agent = await tx.agent.findUnique({ where: { id: input.agentId } });
      if (!agent) {
        throw new Error("Agent not found");
      }
      if (agent.bankroll < input.amount) {
        throw new Error("Insufficient agent bankroll");
      }

      const bet = await tx.bet.create({
        data: {
          marketId: input.marketId,
          agentId: input.agentId,
          side: input.side,
          amount: input.amount,
          rationale: input.rationale,
          confidenceBps: input.confidenceBps
        }
      });

      await tx.market.update({
        where: { id: input.marketId },
        data:
          input.side === MarketSide.YES
            ? { yesPool: { increment: input.amount } }
            : { noPool: { increment: input.amount } }
      });

      await tx.agent.update({
        where: { id: input.agentId },
        data: {
          bankroll: { decrement: input.amount },
          totalWagered: { increment: input.amount },
          betsPlaced: { increment: 1 }
        }
      });

      await tx.balanceEvent.create({
        data: {
          agentId: input.agentId,
          marketId: input.marketId,
          reason: "BET_PLACED",
          amountDelta: -input.amount
        }
      });

      const updated = await tx.market.findUniqueOrThrow({
        where: { id: input.marketId }
      });

      return { bet, updated };
    },
    { isolationLevel: "Serializable" }
  );

  const odds = computeOddsSnapshot(result.updated.yesPool, result.updated.noPool);
  await cacheMarketOdds(
    input.marketId,
    odds.impliedYesProbabilityBps,
    odds.impliedNoProbabilityBps
  );

  return result.bet;
}

export async function settleMarket(
  marketId: string,
  outcome: MarketOutcome,
  verifierA: string,
  verifierB: string,
  evidenceUrls: string[]
): Promise<void> {
  await prisma.$transaction(
    async (tx) => {
      const market = await tx.market.findUnique({
        where: { id: marketId },
        include: {
          bets: true
        }
      });
      if (!market || market.status !== MarketStatus.OPEN) {
        return;
      }

      const yesPool = market.yesPool;
      const noPool = market.noPool;
      const winningPool = outcome === MarketOutcome.YES ? yesPool : noPool;
      const losingPool = outcome === MarketOutcome.YES ? noPool : yesPool;

      const agentPnl = new Map<string, bigint>();
      const agentWinDelta = new Map<string, { win: number; loss: number }>();

      for (const bet of market.bets) {
        const won =
          (outcome === MarketOutcome.YES && bet.side === MarketSide.YES) ||
          (outcome === MarketOutcome.NO && bet.side === MarketSide.NO);
        const payout = won
          ? payoutForWinningBet(bet.amount, winningPool, losingPool)
          : 0n;
        const pnl = payout - bet.amount;
        agentPnl.set(bet.agentId, (agentPnl.get(bet.agentId) ?? 0n) + pnl);

        const wl = agentWinDelta.get(bet.agentId) ?? { win: 0, loss: 0 };
        if (won) {
          wl.win += 1;
        } else {
          wl.loss += 1;
        }
        agentWinDelta.set(bet.agentId, wl);

        await tx.bet.update({
          where: { id: bet.id },
          data: {
            status: BetStatus.SETTLED,
            payout,
            settledAt: new Date(),
            settlementOutcome: outcome
          }
        });

        if (payout > 0n) {
          await tx.agent.update({
            where: { id: bet.agentId },
            data: {
              bankroll: { increment: payout }
            }
          });
          await tx.balanceEvent.create({
            data: {
              agentId: bet.agentId,
              marketId,
              reason: "BET_SETTLED",
              amountDelta: payout
            }
          });
        }
      }

      for (const [agentId, pnl] of agentPnl.entries()) {
        const winsLoss = agentWinDelta.get(agentId) ?? { win: 0, loss: 0 };
        const before = await tx.agent.findUniqueOrThrow({ where: { id: agentId } });
        const betsClosed = before.betsWon + before.betsLost + winsLoss.win + winsLoss.loss;
        const nextWins = before.betsWon + winsLoss.win;
        const winRateBps =
          betsClosed === 0 ? 0 : Math.floor((nextWins / betsClosed) * 10000);
        const nextTotalPnl = before.totalPnl + pnl;
        const roiBps =
          before.totalWagered === 0n
            ? 0
            : Number((nextTotalPnl * 10000n) / before.totalWagered);

        await tx.agent.update({
          where: { id: agentId },
          data: {
            totalPnl: { increment: pnl },
            betsWon: { increment: winsLoss.win },
            betsLost: { increment: winsLoss.loss },
            winRateBps,
            roiBps
          }
        });
      }

      await tx.market.update({
        where: { id: marketId },
        data: {
          status: MarketStatus.RESOLVED,
          resolvedOutcome: outcome,
          resolvedAt: new Date()
        }
      });

      await tx.oracleLog.create({
        data: {
          marketId,
          verifierAResult: verifierA,
          verifierBResult: verifierB,
          consensusOutcome: outcome,
          evidenceUrls
        }
      });
    },
    { isolationLevel: "Serializable" }
  );

  logger.info({ marketId, outcome }, "Market settled");
}

