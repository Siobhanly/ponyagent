import { prisma } from "@ponymarket/db";
import { Router } from "express";
import { z } from "zod";
import { redeemFromAgent, stakeToAgent } from "../services/stake-service";
import { serializeBigInts } from "../utils/serialization";

export const stakesRouter = Router();

const stakeSchema = z.object({
  userId: z.string().min(1),
  agentId: z.string().min(1),
  amount: z.coerce.bigint().positive()
});

stakesRouter.post("/stake", async (req, res, next) => {
  try {
    const payload = stakeSchema.parse(req.body);
    const result = await stakeToAgent(payload);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

stakesRouter.get("/demo-user", async (_req, res, next) => {
  try {
    const user = await prisma.user.upsert({
      where: { walletAddress: "demo:alpha" },
      update: {
        displayName: "Alpha Spectator"
      },
      create: {
        walletAddress: "demo:alpha",
        displayName: "Alpha Spectator",
        balance: 2_000_000n
      }
    });
    res.json(serializeBigInts(user));
  } catch (error) {
    next(error);
  }
});

stakesRouter.post("/redeem", async (req, res, next) => {
  try {
    const payload = stakeSchema.parse(req.body);
    const result = await redeemFromAgent(payload);
    res.status(201).json(result);
  } catch (error) {
    next(error);
  }
});

stakesRouter.get("/users/:id/positions", async (req, res, next) => {
  try {
    const user = await prisma.user.findUniqueOrThrow({
      where: { id: req.params.id },
      include: {
        stakes: {
          include: {
            agent: true
          }
        },
        stakeEvents: {
          orderBy: { createdAt: "desc" },
          take: 30
        }
      }
    });
    const positions = user.stakes.map((stake) => {
      const nav =
        stake.agent.shareSupply === 0n
          ? 0n
          : (stake.shares * stake.agent.bankroll) / stake.agent.shareSupply;
      return {
        stakeId: stake.id,
        agentId: stake.agentId,
        agentName: stake.agent.name,
        shares: stake.shares,
        principal: stake.principal,
        nav,
        pnl: nav - stake.principal
      };
    });
    res.json(
      serializeBigInts({
        user: {
          id: user.id,
          walletAddress: user.walletAddress,
          displayName: user.displayName,
          balance: user.balance
        },
        positions,
        events: user.stakeEvents
      })
    );
  } catch (error) {
    next(error);
  }
});
