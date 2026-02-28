import type { AgentDecision, AgentDecisionInput, SettlementDecision } from "@ponymarket/shared";
import { env } from "../config/env";
import { withRetry } from "../utils/retry";
import { logger } from "../utils/logger";

function deterministicDecision(input: AgentDecisionInput): AgentDecision {
  const edge =
    input.personality.includes("Conservative") || input.personality.includes("verifiable")
      ? 900
      : input.personality.includes("Aggressive")
        ? 300
        : 600;
  const side = input.yesProbabilityBps <= 5000 ? "YES" : "NO";
  const confidenceBps = Math.min(9500, 5000 + Math.abs(5000 - input.yesProbabilityBps));
  const bankroll = BigInt(input.bankroll);
  const raw = (bankroll * BigInt(edge)) / 10000n;
  const minStake = 2_500n;
  const maxStake = 100_000n;
  const stake = raw < minStake ? minStake : raw > maxStake ? maxStake : raw;
  return {
    action: bankroll < minStake ? "SKIP" : "BET",
    side,
    stake: stake.toString(),
    rationale: "Deterministic fallback EV sizing due to unavailable LLM agent service.",
    confidenceBps
  };
}

function deterministicSettlement(text: string): SettlementDecision {
  const normalized = text.toLowerCase();
  const yesHints = ["announced", "released", "launched", "confirmed", "shipped"];
  const noHints = ["delayed", "denied", "cancelled", "did not", "not announced"];
  const yesScore = yesHints.reduce((acc, hint) => (normalized.includes(hint) ? acc + 1 : acc), 0);
  const noScore = noHints.reduce((acc, hint) => (normalized.includes(hint) ? acc + 1 : acc), 0);
  if (yesScore === noScore) {
    return {
      outcome: "UNRESOLVED",
      confidenceBps: 4200,
      evidence: [],
      reasoning: "Heuristic verifier could not reach confidence threshold."
    };
  }
  return {
    outcome: yesScore > noScore ? "YES" : "NO",
    confidenceBps: 7200,
    evidence: [],
    reasoning: "Heuristic verifier derived from evidence string features."
  };
}

export async function requestAgentDecision(input: AgentDecisionInput): Promise<AgentDecision> {
  return withRetry(
    async () => {
      const response = await fetch(`${env.AGENT_SERVICE_URL}/decide`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input)
      });
      if (!response.ok) {
        throw new Error(`Agent service returned ${response.status}`);
      }
      return (await response.json()) as AgentDecision;
    },
    { attempts: 2, baseDelayMs: 300 }
  ).catch((error) => {
    logger.warn({ error }, "Falling back to deterministic agent decision");
    return deterministicDecision(input);
  });
}

export async function requestSettlementVerification(
  prompt: string,
  verifierLabel: "A" | "B"
): Promise<SettlementDecision> {
  return withRetry(
    async () => {
      const response = await fetch(`${env.AGENT_SERVICE_URL}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt, verifier: verifierLabel })
      });
      if (!response.ok) {
        throw new Error(`Verifier ${verifierLabel} returned ${response.status}`);
      }
      return (await response.json()) as SettlementDecision;
    },
    { attempts: 2, baseDelayMs: 300 }
  ).catch((error) => {
    logger.warn({ error, verifierLabel }, "Falling back to deterministic settlement verifier");
    return deterministicSettlement(prompt);
  });
}

