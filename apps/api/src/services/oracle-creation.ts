import { createMarketFromCandidate } from "./market-service";
import { ingestOracleCandidates } from "./oracle-signal";
import { logger } from "../utils/logger";

export async function runOracleCreationCycle(): Promise<void> {
  const candidates = await ingestOracleCandidates();
  for (const candidate of candidates) {
    try {
      await createMarketFromCandidate(candidate);
    } catch (error) {
      logger.warn({ error, title: candidate.title }, "Oracle candidate skipped");
    }
  }
}

