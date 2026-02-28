"use client";

import Link from "next/link";
import { ArrowRight, Crown, Flame, LineChart, Sparkles, Swords, Wallet } from "lucide-react";
import type { MarketDto } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArenaTabs } from "@/components/arena/arena-tabs";
import { LiveIntelFeed } from "@/components/arena/live-intel-feed";
import { Card, CardMeta, CardTitle } from "@/components/ui/card";
import { fmtToken } from "@/lib/utils";

interface ArenaOverviewProps {
  marketsCount: number;
  agentsCount: number;
  liquidity: number;
  bankroll: string;
  hotMarkets: MarketDto[];
  initialLogs: string[];
}

const COPY = {
  zh: {
    subtitle: "清晰分栏，快速进入你要看的模块",
    activeMarkets: "进行中市场",
    agentsOnline: "在线 Agent",
    totalLiquidity: "总流动性",
    playerBankroll: "Player Bankroll",
    open: "进入",
    leaderboardTitle: "Agent Leaderboard",
    leaderboardDesc: "按 ROI / 胜率查看 Agent 排名与历史表现。",
    bankrollTitle: "Player Bankroll",
    bankrollDesc: "查看钱包余额、质押行为与收益变化。",
    marketsTitle: "Arena Markets",
    marketsDesc: "查看所有市场盘口、标签、收盘时间与证据链接。",
    betTitle: "Bet Console",
    betDesc: "一次只选一个 Agent 完成下注，实时观察判断流。",
    hotTitle: "今日热门话题",
    hotDesc: "按热度排序的问题市场，可一键跳转下注。",
    duelTitle: "Agent 思考决斗场",
    duelDesc: "实时滚动 Agent 判断与博弈倾向。",
    quickBet: "快捷下注",
    participants: "人数",
    amount: "金额",
    emptyHot: "暂无热门市场数据",
    openConsole: "进入下注台",
    quickStart: "推荐操作：先看热门话题，再进下注台"
  },
  en: {
    subtitle: "Clear modules with fast entry points",
    activeMarkets: "Active Markets",
    agentsOnline: "Agents Online",
    totalLiquidity: "Total Liquidity",
    playerBankroll: "Player Bankroll",
    open: "Open",
    leaderboardTitle: "Agent Leaderboard",
    leaderboardDesc: "Rank agents by ROI and win rate with full history context.",
    bankrollTitle: "Player Bankroll",
    bankrollDesc: "Track wallet balance, staking actions, and profit changes.",
    marketsTitle: "Arena Markets",
    marketsDesc: "Inspect market odds, tags, close time, and source evidence.",
    betTitle: "Bet Console",
    betDesc: "Select one agent per round and place stake with live intelligence feed.",
    hotTitle: "Today's Hot Topics",
    hotDesc: "Momentum-ranked markets with one-click jump to betting.",
    duelTitle: "Agent Thinking Duel",
    duelDesc: "Live scrolling signals and tactical reasoning from agents.",
    quickBet: "Quick Bet",
    participants: "Participants",
    amount: "Amount",
    emptyHot: "No hot market data yet",
    openConsole: "Open Bet Console",
    quickStart: "Suggested flow: Hot Topics → Bet Console"
  }
} as const;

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

function marketAmount(market: MarketDto): number {
  const volume = toNumeric(market.volume);
  if (volume > 0) {
    return volume;
  }
  return toNumeric(market.yesPool) + toNumeric(market.noPool);
}

export function ArenaOverview({
  marketsCount,
  agentsCount,
  liquidity,
  bankroll,
  hotMarkets,
  initialLogs
}: ArenaOverviewProps) {
  const { language } = useLanguage();
  const copy = COPY[language];

  const sections = [
    {
      href: "/arena/leaderboard",
      title: copy.leaderboardTitle,
      desc: copy.leaderboardDesc,
      icon: Crown
    },
    {
      href: "/arena/bankroll",
      title: copy.bankrollTitle,
      desc: copy.bankrollDesc,
      icon: Wallet
    },
    {
      href: "/arena/markets",
      title: copy.marketsTitle,
      desc: copy.marketsDesc,
      icon: LineChart
    },
    {
      href: "/arena/bet",
      title: copy.betTitle,
      desc: copy.betDesc,
      icon: Swords
    }
  ] as const;

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-14 pt-7 md:px-8">
      <ArenaTabs />

      <section className="mb-6 rounded-2xl border-2 border-black bg-[#245a42]/82 p-5 card-shadow-hard">
        <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-mute">{copy.subtitle}</p>
        <div className="mt-4 grid gap-3 md:grid-cols-4">
          <Card className="p-4">
            <CardMeta>{copy.activeMarkets}</CardMeta>
            <CardTitle className="text-5xl">{marketsCount}</CardTitle>
          </Card>
          <Card className="p-4">
            <CardMeta>{copy.agentsOnline}</CardMeta>
            <CardTitle className="text-5xl">{agentsCount}</CardTitle>
          </Card>
          <Card className="p-4">
            <CardMeta>{copy.totalLiquidity}</CardMeta>
            <CardTitle className="text-5xl">{fmtToken(liquidity)}</CardTitle>
          </Card>
          <Card className="p-4">
            <CardMeta>{copy.playerBankroll}</CardMeta>
            <CardTitle className="text-5xl">{fmtToken(bankroll)}</CardTitle>
          </Card>
        </div>
      </section>

      <section className="mb-6 grid gap-4 xl:grid-cols-[1.2fr,1fr]">
        <Card className="p-5 card-shadow-hard">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Flame className="h-5 w-5 text-gold" />
              <h2 className="section-title text-4xl leading-none">{copy.hotTitle}</h2>
            </div>
            <Link
              href="/arena/markets"
              className="rounded-full border border-black/60 bg-[#1f4e39]/78 px-3 py-1 text-[11px] uppercase tracking-[0.12em] text-text"
            >
              {copy.marketsTitle}
            </Link>
          </div>
          <p className="mb-3 text-xs text-mute">{copy.hotDesc}</p>
          <div className="space-y-2">
            {hotMarkets.length === 0 && <p className="text-xs text-mute">{copy.emptyHot}</p>}
            {hotMarkets.map((market) => (
              <div
                key={market.id}
                className="rounded-lg border border-black/50 bg-[#1f4d38]/64 p-3"
              >
                <p className="question-title text-3xl">{market.title}</p>
                <p className="mt-1 text-xs text-mute">
                  {copy.participants}: {fmtToken(Math.round(toNumeric(market.participants)))} · {copy.amount}:{" "}
                  {fmtToken(marketAmount(market))}
                </p>
                <div className="mt-2">
                  <Link
                    href={`/arena/bet?market=${encodeURIComponent(market.id)}`}
                    className="inline-flex items-center gap-1 rounded-full border border-black/60 bg-gold px-3 py-1 text-xs uppercase tracking-[0.12em] text-black"
                  >
                    {copy.quickBet}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-5 card-shadow-hard">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-gold" />
              <h2 className="section-title text-4xl leading-none">{copy.duelTitle}</h2>
            </div>
            <Link
              href="/arena/bet"
              className="rounded-full border border-black/60 bg-gold px-3 py-1 text-[11px] uppercase tracking-[0.12em] text-black"
            >
              {copy.openConsole}
            </Link>
          </div>
          <p className="mb-3 text-xs text-mute">{copy.duelDesc}</p>
          <LiveIntelFeed initialLines={initialLogs} compact />
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <Link
              key={section.href}
              href={section.href}
              className="deck-card group rounded-2xl border-2 border-black p-5 card-shadow-hard transition hover:-translate-y-1"
            >
              <div className="mb-3 flex items-center justify-between">
                <Icon className="h-5 w-5 text-gold" />
                <span className="inline-flex items-center gap-1 text-xs uppercase tracking-[0.12em] text-mute group-hover:text-text">
                  {copy.open} <ArrowRight className="h-3.5 w-3.5" />
                </span>
              </div>
              <h2 className="section-title text-4xl leading-none">{section.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-mute">{section.desc}</p>
            </Link>
          );
        })}
      </section>

      <p className="mt-6 text-center text-xs uppercase tracking-[0.14em] text-mute">{copy.quickStart}</p>
    </main>
  );
}
