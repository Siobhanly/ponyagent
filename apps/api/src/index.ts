import cors from "cors";
import express from "express";
import { env } from "./config/env";
import { healthRouter } from "./routes/health";
import { marketsRouter } from "./routes/markets";
import { agentsRouter } from "./routes/agents";
import { stakesRouter } from "./routes/stakes";
import { logger } from "./utils/logger";
import { startSchedulers } from "./jobs/scheduler";

const app = express();
const allowedOrigins = new Set([
  "http://localhost:3000",
  "http://127.0.0.1:3000",
  "http://localhost:3001",
  "http://127.0.0.1:3001",
  env.CORS_ORIGIN
]);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.has(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked for origin: ${origin}`));
    }
  })
);
app.use(express.json({ limit: "2mb" }));

app.use("/health", healthRouter);
app.use("/markets", marketsRouter);
app.use("/agents", agentsRouter);
app.use("/staking", stakesRouter);

app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const message = error instanceof Error ? error.message : "Unknown error";
  logger.error({ error }, "API request failed");
  res.status(400).json({ ok: false, error: message });
});

app.listen(env.API_PORT, () => {
  logger.info({ port: env.API_PORT }, "Ponymarket API listening");
  startSchedulers();
});
