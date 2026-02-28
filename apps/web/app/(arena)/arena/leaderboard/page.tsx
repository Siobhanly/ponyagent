import { getAgents } from "@/lib/api";
import { LeaderboardView } from "@/components/arena/leaderboard-view";

export default async function LeaderboardPage() {
  const agents = await getAgents();
  return <LeaderboardView agents={agents} />;
}
