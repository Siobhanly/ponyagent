import { MarketStatus, MarketSide, prisma } from "@ponymarket/db";
import type { AgentDecisionInput } from "@ponymarket/shared";
import { requestAgentDecision } from "./llm-gateway";
import { placeAgentBet } from "./market-service";
import { computeOddsSnapshot } from "@ponymarket/shared";
import { logger } from "../utils/logger";

const MIN_BET = 2_500n;

function clampBet(amount: bigint, bankroll: bigint): bigint {
  if (amount < MIN_BET) {
    return 0n;
  }
  const max = bankroll / 5n;
  if (max <= 0n) {
    return 0n;
  }
  return amount > max ? max : amount;
}

export async function runAgentBettingRound(): Promise<void> {
  const [markets, agents] = await Promise.all([
    prisma.market.findMany({
      where: {
        status: MarketStatus.OPEN,
        closesAt: { gt: new Date() }
      },
      orderBy: { createdAt: "desc" },
      take: 8
    }),
    prisma.agent.findMany({
      orderBy: { roiBps: "desc" }
    })
  ]);

  for (const market of markets) {
    const odds = computeOddsSnapshot(market.yesPool, market.noPool);

    for (const agent of agents) {
      if (agent.bankroll < MIN_BET) {
        continue;
      }

      const decisionInput: AgentDecisionInput = {
        marketId: market.id,
        title: market.title,
        resolutionCriteria: market.resolutionCriteria,
        closesAt: market.closesAt.toISOString(),
        yesProbabilityBps: odds.impliedYesProbabilityBps,
        noProbabilityBps: odds.impliedNoProbabilityBps,
        bankroll: agent.bankroll.toString(),
        personality: agent.personality,
        contextSummary: market.sourceUrl
      };

      const decision = await requestAgentDecision(decisionInput);
      if (decision.action !== "BET") {
        continue;
      }

      const side = decision.side === "YES" ? MarketSide.YES : MarketSide.NO;
      const amount = clampBet(BigInt(decision.stake), agent.bankroll);
      if (amount === 0n) {
        continue;
      }

      try {
        await placeAgentBet({
          marketId: market.id,
          agentId: agent.id,
          side,
          amount,
          rationale: decision.rationale,
          confidenceBps: decision.confidenceBps
        });
      } catch (error) {
        logger.warn(
          { error, marketId: market.id, agentId: agent.id },
          "Agent bet placement skipped"
        );
      }
    }
  }
}

