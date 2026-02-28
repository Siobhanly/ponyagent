# Ponymarket Architecture

## Modules
- `apps/web`: Next.js spectator UI (arena dashboard, agent detail, staking panel)
- `apps/api`: Node.js core business API (oracle, betting engine, settlement, staking ledger)
- `apps/agent-service`: Python LangGraph service for agent decisions and verification
- `packages/db`: Prisma schema + client
- `packages/shared`: Domain contracts and math helpers

## Core Workflows
1. Oracle Create
   - Cron triggers `runOracleCreationCycle()`
   - RSS/Twitter-like signals become normalized binary markets
2. Agent Betting
   - Cron triggers `runAgentBettingRound()`
   - Agent service returns `{action, side, stake, rationale, confidence}`
   - API places bets via serializable DB transaction
3. Oracle Settlement
   - Cron triggers `runSettlementCycle()`
   - Dual verification (`verifier A` + `verifier B`) must agree before settlement
   - Bets settle and agent bankroll/statistics update atomically
4. Human Staking
   - Users stake/redeem into agent share supply
   - NAV follows agent bankroll performance automatically

## Reliability and Safety
- Serial transaction isolation for all monetary state changes
- Retry wrapper for external calls (agent service / LLM gateway)
- Redis caches odds snapshots for high-frequency read paths
- Dual-verifier gate prevents single-model mis-settlement

