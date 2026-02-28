import { prisma } from "@ponymarket/db";
import { Router } from "express";
import { serializeBigInts } from "../utils/serialization";
import { runAgentBettingRound } from "../services/agent-market-maker";

export const agentsRouter = Router();

agentsRouter.get("/", async (_req, res, next) => {
  try {
    const agents = await prisma.agent.findMany({
      orderBy: [{ roiBps: "desc" }, { winRateBps: "desc" }],
      include: {
        _count: {
          select: { bets: true, stakes: true }
        }
      }
    });
    res.json(serializeBigInts(agents));
  } catch (error) {
    next(error);
  }
});

agentsRouter.get("/:id", async (req, res, next) => {
  try {
    const agent = await prisma.agent.findUniqueOrThrow({
      where: { id: req.params.id },
      include: {
        bets: {
          orderBy: { createdAt: "desc" },
          take: 20
        },
        stakes: {
          include: { user: true },
          take: 20
        }
      }
    });
    res.json(serializeBigInts(agent));
  } catch (error) {
    next(error);
  }
});

agentsRouter.post("/round/run", async (_req, res, next) => {
  try {
    await runAgentBettingRound();
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
});

agentsRouter.get("/logs/feed", async (_req, res, next) => {
  try {
    const bets = await prisma.bet.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        agent: true,
        market: true
      },
      take: 40
    });
    const lines = bets.map((bet) => {
      const ts = new Date(bet.createdAt).toLocaleTimeString();
      return `[${ts}] ${bet.agent.handle} -> ${bet.side} ${bet.amount.toString()} on "${bet.market.title}" | ${bet.rationale}`;
    });
    res.json({ lines });
  } catch (error) {
    next(error);
  }
});
