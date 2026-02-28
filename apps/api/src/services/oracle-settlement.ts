import { MarketOutcome, MarketStatus, prisma } from "@ponymarket/db";
import { requestSettlementVerification } from "./llm-gateway";
import { settleMarket } from "./market-service";
import { logger } from "../utils/logger";

async function fetchEvidenceSummary(market: {
  title: string;
  resolutionCriteria: string;
  sourceUrl: string;
}): Promise<{ summary: string; urls: string[] }> {
  const prompt = [
    market.title,
    market.resolutionCriteria,
    `Primary source: ${market.sourceUrl}`
  ].join("\n");
  return {
    summary: prompt,
    urls: [market.sourceUrl]
  };
}

function toOutcome(raw: "YES" | "NO" | "UNRESOLVED"): MarketOutcome | null {
  if (raw === "YES") {
    return MarketOutcome.YES;
  }
  if (raw === "NO") {
    return MarketOutcome.NO;
  }
  return null;
}

export async function runSettlementCycle(): Promise<void> {
  const dueMarkets = await prisma.market.findMany({
    where: {
      status: MarketStatus.OPEN,
      closesAt: { lte: new Date() }
    },
    orderBy: { closesAt: "asc" },
    take: 20
  });

  for (const market of dueMarkets) {
    try {
      const evidence = await fetchEvidenceSummary(market);
      const [verifierA, verifierB] = await Promise.all([
        requestSettlementVerification(evidence.summary, "A"),
        requestSettlementVerification(evidence.summary, "B")
      ]);

      const outcomeA = toOutcome(verifierA.outcome);
      const outcomeB = toOutcome(verifierB.outcome);
      const agreed =
        outcomeA !== null &&
        outcomeB !== null &&
        outcomeA === outcomeB &&
        verifierA.confidenceBps >= 6000 &&
        verifierB.confidenceBps >= 6000;

      if (!agreed || !outcomeA) {
        logger.warn(
          { marketId: market.id, verifierA, verifierB },
          "Settlement skipped due to dual-verifier mismatch"
        );
        continue;
      }

      await settleMarket(
        market.id,
        outcomeA,
        JSON.stringify(verifierA),
        JSON.stringify(verifierB),
        evidence.urls
      );
    } catch (error) {
      logger.error({ error, marketId: market.id }, "Settlement cycle failed for market");
    }
  }
}

