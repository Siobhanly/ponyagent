import { MarketStatus, MarketSide, prisma } from "@ponymarket/db";
import { Router } from "express";
import { z } from "zod";
import { listMarkets, placeAgentBet } from "../services/market-service";
import { serializeBigInts } from "../utils/serialization";
import { runOracleCreationCycle } from "../services/oracle-creation";
import { runSettlementCycle } from "../services/oracle-settlement";
import { listPolymarketMarkets } from "../services/polymarket-market-data";
import { env } from "../config/env";
import { logger } from "../utils/logger";

export const marketsRouter = Router();

marketsRouter.get("/", async (req, res, next) => {
  try {
    const status = req.query.status;
    const parsedStatus =
      typeof status === "string" && Object.values(MarketStatus).includes(status as MarketStatus)
        ? (status as MarketStatus)
        : undefined;
    const sourceQuery = req.query.source;
    const requestedSource =
      sourceQuery === "polymarket" || sourceQuery === "local"
        ? sourceQuery
        : env.MARKET_DATA_SOURCE;

    if (requestedSource === "polymarket") {
      try {
        const markets = await listPolymarketMarkets(parsedStatus);
        res.json(markets);
        return;
      } catch (error) {
        logger.warn({ error }, "Polymarket source failed, falling back to local markets");
      }
    }

    const localMarkets = await listMarkets(parsedStatus);
    res.json(serializeBigInts(localMarkets));
  } catch (error) {
    next(error);
  }
});

marketsRouter.post("/oracle/run", async (_req, res, next) => {
  try {
    await runOracleCreationCycle();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

marketsRouter.post("/settlement/run", async (_req, res, next) => {
  try {
    await runSettlementCycle();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

marketsRouter.post("/:id/bets", async (req, res, next) => {
  try {
    const payload = z
      .object({
        agentId: z.string().min(1),
        side: z.enum(["YES", "NO"]),
        amount: z.coerce.bigint().positive(),
        rationale: z.string().default("Manual override bet"),
        confidenceBps: z.coerce.number().int().min(0).max(10000).default(5000)
      })
      .parse(req.body);

    const bet = await placeAgentBet({
      marketId: req.params.id,
      agentId: payload.agentId,
      side: payload.side === "YES" ? MarketSide.YES : MarketSide.NO,
      amount: payload.amount,
      rationale: payload.rationale,
      confidenceBps: payload.confidenceBps
    });

    res.status(201).json(serializeBigInts(bet));
  } catch (error) {
    next(error);
  }
});

marketsRouter.get("/:id/depth", async (req, res, next) => {
  try {
    const market = await prisma.market.findUniqueOrThrow({
      where: { id: req.params.id }
    });
    res.json(
      serializeBigInts({
        marketId: market.id,
        yesPool: market.yesPool,
        noPool: market.noPool
      })
    );
  } catch (error) {
    next(error);
  }
});
