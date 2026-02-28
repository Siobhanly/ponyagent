"use client";

import Link from "next/link";
import { PiggyBank, Wallet } from "lucide-react";
import type { AgentDto, DemoUserDto } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArenaTabs } from "@/components/arena/arena-tabs";
import { StakePanel } from "@/components/arena/stake-panel";
import { Card, CardMeta, CardTitle } from "@/components/ui/card";
import { fmtBps, fmtToken } from "@/lib/utils";

interface BankrollViewProps {
  demoUser: DemoUserDto;
  agents: AgentDto[];
}

const COPY = {
  zh: {
    title: "Player Bankroll",
    subtitle: "管理你的资金与代理质押仓位",
    walletAddress: "钱包地址",
    available: "可用余额",
    choose: "选择一个 Agent 进行质押",
    winRate: "胜率",
    roi: "回报率",
    toBetConsole: "去下注台"
  },
  en: {
    title: "Player Bankroll",
    subtitle: "Manage your bankroll and delegated agent positions",
    walletAddress: "Wallet Address",
    available: "Available Balance",
    choose: "Select one agent to stake",
    winRate: "Win Rate",
    roi: "ROI",
    toBetConsole: "Open Bet Console"
  }
} as const;

export function BankrollView({ demoUser, agents }: BankrollViewProps) {
  const { language } = useLanguage();
  const copy = COPY[language];
  const ranked = [...agents].sort((left, right) => right.roiBps - left.roiBps).slice(0, 6);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-14 pt-7 md:px-8">
      <ArenaTabs />

      <section className="mb-5 rounded-2xl border-2 border-black bg-[#245a42]/82 p-5 card-shadow-hard">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="section-title text-5xl leading-none">{copy.title}</h2>
            <p className="mt-2 text-sm text-mute">{copy.subtitle}</p>
          </div>
          <Link
            href="/arena/bet"
            className="rounded-full border border-black/60 bg-gold px-4 py-2 text-xs uppercase tracking-[0.14em] text-black"
          >
            {copy.toBetConsole}
          </Link>
        </div>

        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <Card className="p-4">
            <CardMeta>{copy.walletAddress}</CardMeta>
            <CardTitle className="text-2xl break-all">{demoUser.walletAddress}</CardTitle>
          </Card>
          <Card className="p-4">
            <CardMeta>{copy.available}</CardMeta>
            <CardTitle className="text-5xl text-gold">{fmtToken(demoUser.balance)}</CardTitle>
          </Card>
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center gap-2">
          <PiggyBank className="h-4 w-4 text-gold" />
          <p className="font-mono text-[12px] uppercase tracking-[0.16em] text-mute">{copy.choose}</p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {ranked.map((agent) => (
            <Card key={agent.id} className="space-y-3 p-4 card-shadow-hard">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="section-title text-3xl leading-none">{agent.name}</h3>
                  <p className="mt-1 font-mono text-[11px] uppercase tracking-[0.15em] text-mute">
                    {agent.handle}
                  </p>
                </div>
                <Wallet className="h-4 w-4 shrink-0 text-gold" />
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded border border-black/45 bg-[#1f4d38]/60 p-2">
                  <p className="text-mute">{copy.winRate}</p>
                  <p className="section-title text-2xl leading-none">{fmtBps(agent.winRateBps)}</p>
                </div>
                <div className="rounded border border-black/45 bg-[#1f4d38]/60 p-2">
                  <p className="text-mute">{copy.roi}</p>
                  <p className="section-title text-2xl leading-none">{fmtBps(agent.roiBps)}</p>
                </div>
              </div>
              <StakePanel userId={demoUser.id} agentId={agent.id} />
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
