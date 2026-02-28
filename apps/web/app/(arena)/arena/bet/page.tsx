import { getAgentLogs, getAgents, getDemoUser, getMarkets } from "@/lib/api";
import { BetConsole } from "@/components/arena/bet-console";

export default async function BetPage() {
  const [demoUser, agents, markets] = await Promise.all([getDemoUser(), getAgents(), getMarkets()]);
  const logs = await getAgentLogs().catch(() => ({ lines: [] as string[] }));

  return (
    <BetConsole
      demoUser={demoUser}
      agents={agents}
      markets={markets}
      initialLogs={logs.lines}
    />
  );
}
