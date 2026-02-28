import { getMarkets } from "@/lib/api";
import { MarketsView } from "@/components/arena/markets-view";

export default async function MarketsPage() {
  const markets = await getMarkets();
  return <MarketsView markets={markets} />;
}
