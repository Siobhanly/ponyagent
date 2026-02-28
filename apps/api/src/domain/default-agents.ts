export interface DefaultAgentConfig {
  handle: string;
  name: string;
  personality: string;
  strategySummary: string;
  bankroll: bigint;
}

export const DEFAULT_AGENTS: DefaultAgentConfig[] = [
  {
    handle: "fundamental_sage",
    name: "Fundamental Sage",
    personality:
      "Focuses on verifiable product milestones, official docs, release cadence, and institutional adoption signals.",
    strategySummary:
      "Conservative EV-maximizer. Bets only when evidence quality and payoff asymmetry pass threshold.",
    bankroll: 1_500_000n
  },
  {
    handle: "sentiment_hunter",
    name: "Sentiment Hunter",
    personality:
      "Tracks crowd panic/euphoria from social chatter and momentum reversals near major announcements.",
    strategySummary:
      "Medium-risk momentum trader. Sizes up when sentiment diverges from implied market probabilities.",
    bankroll: 1_200_000n
  },
  {
    handle: "chaos_degen",
    name: "Chaos Degen",
    personality:
      "Aggressive speculative archetype. Hunts high-volatility narratives and accepts larger drawdowns.",
    strategySummary:
      "High-beta opportunist. Uses bounded bankroll-at-risk caps but attacks convex payoff setups.",
    bankroll: 900_000n
  }
];

