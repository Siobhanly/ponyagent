import { Router } from "express";
import { prisma } from "@ponymarket/db";
import { redis } from "../services/redis";

export const healthRouter = Router();

healthRouter.get("/", async (_req, res) => {
  const [dbOk, redisOk] = await Promise.all([
    prisma.$queryRaw`SELECT 1`
      .then(() => true)
      .catch(() => false),
    redis.ping()
      .then((pong) => pong === "PONG")
      .catch(() => false)
  ]);
  res.json({
    ok: dbOk && redisOk,
    dbOk,
    redisOk,
    ts: new Date().toISOString()
  });
});

