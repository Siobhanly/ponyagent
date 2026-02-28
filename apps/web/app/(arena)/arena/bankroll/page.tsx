import { getAgents, getDemoUser } from "@/lib/api";
import { BankrollView } from "@/components/arena/bankroll-view";

export default async function BankrollPage() {
  const [demoUser, agents] = await Promise.all([getDemoUser(), getAgents()]);
  return <BankrollView demoUser={demoUser} agents={agents} />;
}
