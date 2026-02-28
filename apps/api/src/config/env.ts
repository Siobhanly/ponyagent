import { config } from "dotenv";
import { z } from "zod";

config();

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  API_PORT: z.coerce.number().default(8787),
  DATABASE_URL: z
    .string()
    .default("postgresql://ponymarket:ponymarket@localhost:5432/ponymarket"),
  REDIS_URL: z.string().default("redis://localhost:6379"),
  ORACLE_INTERVAL_CRON: z.string().default("*/15 * * * *"),
  AGENT_INTERVAL_CRON: z.string().default("*/5 * * * *"),
  SETTLEMENT_INTERVAL_CRON: z.string().default("*/10 * * * *"),
  TAVILY_API_KEY: z.string().optional(),
  X_BEARER_TOKEN: z.string().optional(),
  OPENAI_API_KEY: z.string().optional(),
  ANTHROPIC_API_KEY: z.string().optional(),
  AGENT_SERVICE_URL: z.string().default("http://localhost:8090"),
  CORS_ORIGIN: z.string().default("http://localhost:3000"),
  MARKET_DATA_SOURCE: z.enum(["local", "polymarket"]).default("polymarket"),
  POLYMARKET_GAMMA_API_URL: z.string().url().default("https://gamma-api.polymarket.com"),
  POLYMARKET_MARKETS_LIMIT: z.coerce.number().int().positive().max(500).default(60),
  POLYMARKET_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(12000)
});

export const env = schema.parse(process.env);
