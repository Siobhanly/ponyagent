export type MarketSide = "YES" | "NO";
export type MarketStatus = "OPEN" | "RESOLVED" | "CANCELLED";
export type StakeEventType = "STAKE" | "UNSTAKE" | "REALIZED_PNL";
export type BetStatus = "OPEN" | "SETTLED" | "VOIDED";

export interface OddsSnapshot {
  yesPool: bigint;
  noPool: bigint;
  totalPool: bigint;
  impliedYesProbabilityBps: number;
  impliedNoProbabilityBps: number;
}

export interface OracleCandidate {
  title: string;
  resolutionCriteria: string;
  sourceUrl: string;
  closesAt: Date;
  confidence: number;
  tags: string[];
}

export interface AgentDecisionInput {
  marketId: string;
  title: string;
  resolutionCriteria: string;
  closesAt: string;
  yesProbabilityBps: number;
  noProbabilityBps: number;
  bankroll: string;
  personality: string;
  contextSummary: string;
}

export interface AgentDecision {
  action: "BET" | "SKIP";
  side: MarketSide;
  stake: string;
  rationale: string;
  confidenceBps: number;
}

export interface SettlementDecision {
  outcome: "YES" | "NO" | "UNRESOLVED";
  confidenceBps: number;
  evidence: string[];
  reasoning: string;
}

export function calculateImpliedProbabilityBps(
  sidePool: bigint,
  oppositePool: bigint
): number {
  const total = sidePool + oppositePool;
  if (total === 0n) {
    return 5000;
  }
  return Number((sidePool * 10000n) / total);
}

export function computeOddsSnapshot(
  yesPool: bigint,
  noPool: bigint
): OddsSnapshot {
  const totalPool = yesPool + noPool;
  return {
    yesPool,
    noPool,
    totalPool,
    impliedYesProbabilityBps: calculateImpliedProbabilityBps(yesPool, noPool),
    impliedNoProbabilityBps: calculateImpliedProbabilityBps(noPool, yesPool)
  };
}

export function multiplyBps(amount: bigint, bps: number): bigint {
  return (amount * BigInt(bps)) / 10000n;
}

export function safeBigInt(input: string | number | bigint): bigint {
  if (typeof input === "bigint") {
    return input;
  }
  return BigInt(input);
}

