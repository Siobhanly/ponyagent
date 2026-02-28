"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Clock3, Dice5, ShieldAlert, Sparkles, Swords } from "lucide-react";
import type { AgentDto, DemoUserDto, MarketDto } from "@/lib/api";
import { postStake } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArenaTabs } from "@/components/arena/arena-tabs";
import { LiveIntelFeed } from "@/components/arena/live-intel-feed";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardTitle } from "@/components/ui/card";
import { clampPercent, fmtBps, fmtToken, fmtUtcShort } from "@/lib/utils";

interface BetConsoleProps {
  demoUser: DemoUserDto;
  agents: AgentDto[];
  markets: MarketDto[];
  initialLogs: string[];
}

function probabilityFromPools(yesPool: string, noPool: string) {
  const yes = Number(yesPool);
  const no = Number(noPool);
  const total = yes + no;
  if (total <= 0) {
    return { yes: 50, no: 50 };
  }
  return {
    yes: clampPercent((yes / total) * 100),
    no: clampPercent((no / total) * 100)
  };
}

export function BetConsole({ demoUser, agents, markets, initialLogs }: BetConsoleProps) {
  const { language } = useLanguage();
  const searchParams = useSearchParams();

  const copy =
    language === "zh"
      ? {
          title: "Bet Console",
          subtitle: "每次选择一个 Agent 下注，实时查看其判断流",
          selectedAgent: "已选 Agent",
          selectedMarket: "目标市场",
          amount: "下注金额",
          side: "倾向方向",
          yes: "看涨 (YES)",
          no: "看跌 (NO)",
          bankroll: "可用余额",
          execute: "确认下注",
          executing: "下注中...",
          quickPick: "快捷金额",
          confidence: "胜率",
          roi: "ROI",
          closeAt: "收盘时间",
          delegateNote: "下注后资金将质押给该 Agent，由 Agent 自主执行具体交易策略。",
          riskNotice: "高风险提醒",
          riskBody: "预测市场具有高波动和不确定性，请只使用可承受损失的资金。",
          success: "下注已提交",
          failed: "下注失败",
          timeWindow: "本轮窗口",
          sec: "秒",
          odds: "当前赔率",
          market: "市场",
          latestThinking: "最新判断",
          trendLabel: "当前倾向"
        }
      : {
          title: "Bet Console",
          subtitle: "Pick one agent per round and watch real-time decision flow",
          selectedAgent: "Selected Agent",
          selectedMarket: "Target Market",
          amount: "Bet Amount",
          side: "Preferred Side",
          yes: "Bullish (YES)",
          no: "Bearish (NO)",
          bankroll: "Available Bankroll",
          execute: "Place Bet",
          executing: "Placing...",
          quickPick: "Quick Amount",
          confidence: "Win Rate",
          roi: "ROI",
          closeAt: "Closes At",
          delegateNote: "Your stake is delegated to this agent; execution decisions are made by the agent.",
          riskNotice: "Risk Notice",
          riskBody: "Prediction markets are volatile and uncertain. Stake only what you can afford to lose.",
          success: "Bet submitted",
          failed: "Bet failed",
          timeWindow: "Round Window",
          sec: "sec",
          odds: "Current Odds",
          market: "Market",
          latestThinking: "Latest Thinking",
          trendLabel: "Current Tilt"
        };

  const [selectedAgentId, setSelectedAgentId] = useState(agents[0]?.id ?? "");
  const [selectedMarketId, setSelectedMarketId] = useState(markets[0]?.id ?? "");
  const [amount, setAmount] = useState("10000");
  const [side, setSide] = useState<"YES" | "NO">("YES");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [roundSec, setRoundSec] = useState(90);

  useEffect(() => {
    const qsAgent = searchParams.get("agent");
    if (qsAgent && agents.some((agent) => agent.id === qsAgent)) {
      setSelectedAgentId(qsAgent);
    }
    const qsMarket = searchParams.get("market");
    if (qsMarket && markets.some((market) => market.id === qsMarket)) {
      setSelectedMarketId(qsMarket);
    }
  }, [agents, markets, searchParams]);

  useEffect(() => {
    if (!selectedMarketId && markets[0]?.id) {
      setSelectedMarketId(markets[0].id);
    }
  }, [markets, selectedMarketId]);

  useEffect(() => {
    const timer = setInterval(() => {
      setRoundSec((prev) => (prev <= 1 ? 90 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const selectedAgent = useMemo(
    () => agents.find((agent) => agent.id === selectedAgentId) ?? agents[0],
    [agents, selectedAgentId]
  );
  const selectedMarket = useMemo(
    () => markets.find((market) => market.id === selectedMarketId) ?? markets[0],
    [markets, selectedMarketId]
  );
  const odds = selectedMarket ? probabilityFromPools(selectedMarket.yesPool, selectedMarket.noPool) : { yes: 50, no: 50 };
  const topThought = initialLogs.at(-1) ?? "";

  async function submitBet() {
    if (!selectedAgent) return;
    setLoading(true);
    setStatus("");
    try {
      await postStake({
        userId: demoUser.id,
        agentId: selectedAgent.id,
        amount
      });
      setStatus(`${copy.success} · ${selectedAgent.name} · ${side}`);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : copy.failed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-14 pt-7 md:px-8">
      <ArenaTabs />

      <section className="mb-5 grid gap-4 xl:grid-cols-[1.35fr,1fr]">
        <Card className="space-y-4 p-5 card-shadow-hard">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Swords className="h-5 w-5 text-gold" />
              <h2 className="section-title text-5xl leading-none">{copy.title}</h2>
            </div>
            <div className="inline-flex items-center gap-2 rounded-full border border-black/60 bg-[#1d4a35]/75 px-3 py-1 text-[11px] uppercase tracking-[0.14em] text-text">
              <Clock3 className="h-3.5 w-3.5 text-gold" />
              {copy.timeWindow}: {roundSec} {copy.sec}
            </div>
          </div>
          <p className="text-sm text-mute">{copy.subtitle}</p>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-mute">{copy.selectedAgent}</p>
              <select
                value={selectedAgentId}
                onChange={(e) => setSelectedAgentId(e.target.value)}
                className="arena-select h-10 w-full rounded-md px-3 text-sm"
              >
                {agents.map((agent) => (
                  <option key={agent.id} value={agent.id} className="bg-[#163a2b]">
                    {agent.name} ({agent.handle})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-mute">{copy.selectedMarket}</p>
              <select
                value={selectedMarketId}
                onChange={(e) => setSelectedMarketId(e.target.value)}
                className="arena-select h-10 w-full rounded-md px-3 text-sm"
              >
                {markets.map((market) => (
                  <option key={market.id} value={market.id} className="bg-[#163a2b]">
                    {market.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-mute">{copy.amount}</p>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="numeric" />
              <div className="flex flex-wrap gap-1">
                <span className="mr-1 text-[10px] uppercase tracking-[0.14em] text-mute">{copy.quickPick}</span>
                {["1000", "5000", "10000", "25000"].map((value) => (
                  <button
                    key={value}
                    type="button"
                    className="rounded border border-black/60 bg-[#234f3a]/80 px-2 py-1 text-[10px] uppercase tracking-[0.12em] hover:border-gold hover:text-gold"
                    onClick={() => setAmount(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1">
              <p className="text-xs uppercase tracking-[0.14em] text-mute">{copy.side}</p>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSide("YES")}
                  className={`rounded-md border px-3 py-2 text-sm ${side === "YES" ? "border-data bg-data/20 text-data" : "border-black/60 bg-[#1f4e39]/78 text-text"}`}
                >
                  {copy.yes}
                </button>
                <button
                  type="button"
                  onClick={() => setSide("NO")}
                  className={`rounded-md border px-3 py-2 text-sm ${side === "NO" ? "border-alpha bg-alpha/20 text-alpha" : "border-black/60 bg-[#1f4e39]/78 text-text"}`}
                >
                  {copy.no}
                </button>
              </div>
            </div>
          </div>

          <div className="grid gap-2 rounded-lg border border-black/45 bg-[#1d4b36]/62 p-3 md:grid-cols-2">
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-mute">{copy.confidence}</p>
              <p className="section-title text-3xl leading-none">{fmtBps(selectedAgent?.winRateBps ?? 0)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-mute">{copy.roi}</p>
              <p className="section-title text-3xl leading-none">{fmtBps(selectedAgent?.roiBps ?? 0)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-mute">{copy.bankroll}</p>
              <p className="section-title text-3xl leading-none text-gold">{fmtToken(demoUser.balance)}</p>
            </div>
            <div>
              <p className="text-[11px] uppercase tracking-[0.12em] text-mute">{copy.closeAt}</p>
              <p className="font-mono text-sm">{selectedMarket ? fmtUtcShort(selectedMarket.closesAt) : "--"}</p>
            </div>
          </div>

          <div className="rounded-lg border border-black/45 bg-[#1d4b36]/62 p-3">
            <p className="mb-1 text-[11px] uppercase tracking-[0.12em] text-mute">{copy.odds}</p>
            <div className="market-meter h-3 overflow-hidden rounded-full">
              <div className="market-meter-yes h-full" style={{ width: `${odds.yes}%` }} />
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-data/45 bg-data/10 p-2 text-data">
                YES {odds.yes.toFixed(1)}%
              </div>
              <div className="rounded border border-alpha/45 bg-alpha/10 p-2 text-alpha">
                NO {odds.no.toFixed(1)}%
              </div>
            </div>
          </div>

          <Button disabled={loading || !selectedAgent} onClick={submitBet} className="h-12 w-full text-2xl">
            {loading ? copy.executing : copy.execute}
          </Button>
          {status && <p className="text-xs text-mute">{status}</p>}
          <p className="text-xs text-mute">{copy.delegateNote}</p>
        </Card>

        <div className="space-y-4">
          <Card className="p-4 card-shadow-hard">
            <div className="mb-2 flex items-center gap-2">
              <Dice5 className="h-4 w-4 text-gold" />
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mute">
                {copy.market}
              </p>
            </div>
            <p className="question-title text-[clamp(1.8rem,3.1vw,3.4rem)]">
              {selectedMarket?.title ?? "--"}
            </p>
            <p className="mt-2 text-xs text-mute">{selectedMarket?.resolutionCriteria ?? "--"}</p>
            <div className="mt-3 rounded border border-black/45 bg-[#1f4d38]/60 p-2 text-xs">
              <p className="text-mute">{copy.latestThinking}</p>
              <p className="mt-1 line-clamp-3 text-text/95">{topThought || "--"}</p>
            </div>
            <div className="mt-2">
              <Badge className={side === "YES" ? "border-data/70 text-data" : "border-alpha/70 text-alpha"}>
                {copy.trendLabel}: {side}
              </Badge>
            </div>
          </Card>

          <Card className="p-4 card-shadow-hard border-alpha/45">
            <div className="mb-2 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-alpha" />
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-alpha">{copy.riskNotice}</p>
            </div>
            <p className="text-xs leading-relaxed text-mute">{copy.riskBody}</p>
          </Card>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-gold" />
          <p className="font-mono text-[11px] uppercase tracking-[0.15em] text-mute">{copy.latestThinking}</p>
        </div>
        <LiveIntelFeed initialLines={initialLogs} />
      </section>
    </main>
  );
}
