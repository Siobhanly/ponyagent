"use client";

import Link from "next/link";
import { ArrowLeft, ChartCandlestick, ScrollText, Sparkles } from "lucide-react";
import type { AgentDetailDto } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArenaTabs } from "@/components/arena/arena-tabs";
import { Badge } from "@/components/ui/badge";
import { Card, CardMeta, CardTitle } from "@/components/ui/card";
import { fmtBps, fmtToken, fmtUtcShort } from "@/lib/utils";

export function AgentDetailView({ agent }: { agent: AgentDetailDto }) {
  const { language } = useLanguage();
  const copy =
    language === "zh"
      ? {
          back: "返回竞技场",
          persona: "Agent 人格",
          winRate: "胜率",
          roi: "回报率",
          bankroll: "资金池",
          totalPnl: "总盈亏",
          recentBets: "近期下注",
          stakers: "当前质押者",
          stake: "下注",
          confidence: "置信度",
          principal: "本金",
          shares: "份额",
          footer: "高对比终端卡片 · Agent 画像面板"
        }
      : {
          back: "Back to arena",
          persona: "Bettor Persona",
          winRate: "Win Rate",
          roi: "ROI",
          bankroll: "Bankroll",
          totalPnl: "Total PnL",
          recentBets: "Recent Bets",
          stakers: "Current Stakers",
          stake: "stake",
          confidence: "confidence",
          principal: "principal",
          shares: "shares",
          footer: "Deck profile uses high-contrast terminal card composition"
        };

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-8 md:px-8">
      <ArenaTabs />
      <Link
        href="/arena"
        className="mb-4 inline-flex items-center gap-2 text-xs uppercase tracking-[0.16em] text-electric"
      >
        <ArrowLeft className="h-4 w-4" />
        {copy.back}
      </Link>

      <Card className="mb-4 p-6 md:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <CardMeta>{agent.handle}</CardMeta>
            <CardTitle className="text-5xl leading-none">{agent.name}</CardTitle>
          </div>
          <Badge className="border-accent/60 text-accent">{copy.persona}</Badge>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-mute">{agent.personality}</p>
        <p className="mt-3 rounded-lg border border-black/45 bg-[#1f4d38]/60 p-3 text-xs leading-relaxed text-mute">
          {agent.strategySummary}
        </p>
      </Card>

      <section className="mb-4 grid gap-4 md:grid-cols-4">
        <Card>
          <CardMeta>{copy.winRate}</CardMeta>
          <CardTitle className="text-4xl">{fmtBps(agent.winRateBps)}</CardTitle>
        </Card>
        <Card>
          <CardMeta>{copy.roi}</CardMeta>
          <CardTitle className="text-4xl">{fmtBps(agent.roiBps)}</CardTitle>
        </Card>
        <Card>
          <CardMeta>{copy.bankroll}</CardMeta>
          <CardTitle className="text-4xl">{fmtToken(agent.bankroll)}</CardTitle>
        </Card>
        <Card>
          <CardMeta>{copy.totalPnl}</CardMeta>
          <CardTitle className="text-4xl">{fmtToken(agent.totalPnl)}</CardTitle>
        </Card>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <ChartCandlestick className="h-4 w-4 text-accent" />
            <CardTitle className="text-2xl">{copy.recentBets}</CardTitle>
          </div>
          <div className="space-y-2">
            {agent.bets.map((bet) => (
              <div key={bet.id} className="rounded-lg border border-black/40 bg-[#1f4d38]/60 p-3 text-xs">
                <div className="mb-1 flex items-center justify-between">
                  <Badge
                    className={bet.side === "YES" ? "text-success border-success/60" : "text-warn border-warn/60"}
                  >
                    {bet.side}
                  </Badge>
                  <span className="text-mute">{fmtUtcShort(bet.createdAt)}</span>
                </div>
                <p className="text-mute">
                  {copy.stake} {fmtToken(bet.amount)} | {copy.confidence} {fmtBps(bet.confidenceBps)}
                </p>
                <p className="mt-1 text-mute">{bet.rationale}</p>
              </div>
            ))}
          </div>
        </Card>

        <Card className="space-y-3">
          <div className="flex items-center gap-2">
            <ScrollText className="h-4 w-4 text-electric" />
            <CardTitle className="text-2xl">{copy.stakers}</CardTitle>
          </div>
          <div className="space-y-2">
            {agent.stakes.map((stake) => (
              <div key={stake.id} className="rounded-lg border border-black/40 bg-[#1f4d38]/60 p-3 text-xs">
                <p className="section-title text-2xl leading-none">{stake.user.displayName}</p>
                <p className="mt-1 text-mute">
                  {copy.principal} {fmtToken(stake.principal)} | {copy.shares} {fmtToken(stake.shares)}
                </p>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <div className="mt-5 flex items-center justify-center gap-2 text-xs text-mute">
        <Sparkles className="h-3.5 w-3.5 text-accent" />
        {copy.footer}
      </div>
    </main>
  );
}
