import cron from "node-cron";
import { env } from "../config/env";
import { runOracleCreationCycle } from "../services/oracle-creation";
import { runAgentBettingRound } from "../services/agent-market-maker";
import { runSettlementCycle } from "../services/oracle-settlement";
import { logger } from "../utils/logger";

export function startSchedulers(): void {
  cron.schedule(env.ORACLE_INTERVAL_CRON, async () => {
    logger.info("Running Oracle creation cycle");
    await runOracleCreationCycle();
  });

  cron.schedule(env.AGENT_INTERVAL_CRON, async () => {
    logger.info("Running agent betting round");
    await runAgentBettingRound();
  });

  cron.schedule(env.SETTLEMENT_INTERVAL_CRON, async () => {
    logger.info("Running settlement cycle");
    await runSettlementCycle();
  });
}

