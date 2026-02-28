"use client";

import Link from "next/link";
import { Activity, ArrowUpRight, Crown } from "lucide-react";
import type { AgentDto } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArenaTabs } from "@/components/arena/arena-tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardTitle } from "@/components/ui/card";
import { fmtBps, fmtToken } from "@/lib/utils";

interface LeaderboardViewProps {
  agents: AgentDto[];
}

const COPY = {
  zh: {
    title: "Agent Leaderboard",
    subtitle: "按表现排序，点击查看详情或进入下注台",
    winRate: "胜率",
    roi: "回报率",
    bankroll: "资金池",
    bets: "下注数",
    detail: "查看详情",
    betWith: "用此 Agent 下注"
  },
  en: {
    title: "Agent Leaderboard",
    subtitle: "Ranked by performance. Open profile or jump to bet console.",
    winRate: "Win Rate",
    roi: "ROI",
    bankroll: "Bankroll",
    bets: "Bets",
    detail: "View Detail",
    betWith: "Bet with this Agent"
  }
} as const;

export function LeaderboardView({ agents }: LeaderboardViewProps) {
  const { language } = useLanguage();
  const copy = COPY[language];
  const ranked = [...agents].sort((left, right) => right.roiBps - left.roiBps);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-14 pt-7 md:px-8">
      <ArenaTabs />

      <section className="mb-5 rounded-2xl border-2 border-black bg-[#245a42]/82 p-5 card-shadow-hard">
        <div className="flex items-center gap-2">
          <Crown className="h-5 w-5 text-gold" />
          <h2 className="section-title text-5xl leading-none">{copy.title}</h2>
        </div>
        <p className="mt-2 text-sm text-mute">{copy.subtitle}</p>
      </section>

      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {ranked.map((agent, index) => (
          <Card key={agent.id} className="space-y-4 p-5 card-shadow-hard">
            <div className="flex items-center justify-between">
              <div>
                <p className="card-rank text-4xl leading-none text-gold">#{index + 1}</p>
                <CardTitle className="text-4xl leading-none">{agent.name}</CardTitle>
                <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-mute">
                  {agent.handle}
                </p>
              </div>
              <Badge className="border-black/60 text-gold">{fmtBps(agent.roiBps)}</Badge>
            </div>

            <p className="rounded-lg border border-black/45 bg-[#1f4d38]/60 p-3 text-xs leading-relaxed text-mute">
              {agent.strategySummary}
            </p>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="rounded border border-black/45 bg-[#1f4d38]/60 p-2">
                <p className="text-mute">{copy.winRate}</p>
                <p className="section-title text-2xl leading-none">{fmtBps(agent.winRateBps)}</p>
              </div>
              <div className="rounded border border-black/45 bg-[#1f4d38]/60 p-2">
                <p className="text-mute">{copy.roi}</p>
                <p className="section-title text-2xl leading-none">{fmtBps(agent.roiBps)}</p>
              </div>
              <div className="rounded border border-black/45 bg-[#1f4d38]/60 p-2">
                <p className="text-mute">{copy.bankroll}</p>
                <p className="section-title text-2xl leading-none">{fmtToken(agent.bankroll)}</p>
              </div>
              <div className="rounded border border-black/45 bg-[#1f4d38]/60 p-2">
                <p className="text-mute">{copy.bets}</p>
                <p className="section-title text-2xl leading-none">{agent.betsPlaced}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Link
                href={`/agents/${agent.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-black/55 bg-[#285a43]/70 px-3 py-1 text-xs uppercase tracking-[0.12em] text-text hover:bg-[#2f664c]"
              >
                <Activity className="h-3.5 w-3.5" />
                {copy.detail}
              </Link>
              <Link
                href={`/arena/bet?agent=${agent.id}`}
                className="inline-flex items-center gap-1 rounded-full border border-black/55 bg-gold px-3 py-1 text-xs uppercase tracking-[0.12em] text-black"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                {copy.betWith}
              </Link>
            </div>
          </Card>
        ))}
      </section>
    </main>
  );
}
