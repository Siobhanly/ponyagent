import { getAgentLogs, getAgents, getDemoUser, getMarkets } from "@/lib/api";
import { ArenaOverview } from "@/components/arena/arena-overview";

function toNumeric(value: string | number | undefined): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  if (typeof value === "string") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  return 0;
}

export default async function ArenaPage() {
  const [markets, agents, demoUser, logs] = await Promise.all([
    getMarkets(),
    getAgents(),
    getDemoUser(),
    getAgentLogs().catch(() => ({ lines: [] as string[] }))
  ]);
  const liquidity = markets.reduce(
    (acc, market) => acc + Number(market.yesPool) + Number(market.noPool),
    0
  );
  const hotMarkets = [...markets]
    .sort((a, b) => {
      const scoreA =
        toNumeric(a.hotScore) + toNumeric(a.volume24h) * 0.6 + toNumeric(a.participants) * 100;
      const scoreB =
        toNumeric(b.hotScore) + toNumeric(b.volume24h) * 0.6 + toNumeric(b.participants) * 100;
      return scoreB - scoreA;
    })
    .slice(0, 3);

  return (
    <ArenaOverview
      marketsCount={markets.length}
      agentsCount={agents.length}
      liquidity={liquidity}
      bankroll={demoUser.balance}
      hotMarkets={hotMarkets}
      initialLogs={logs.lines}
    />
  );
}
