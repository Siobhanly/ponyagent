"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cpu } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/language-provider";

const ITEMS = [
  { href: "/arena", key: "arena" },
  { href: "/arena/leaderboard", key: "leaderboard" },
  { href: "/arena/bankroll", key: "bankroll" },
  { href: "/arena/markets", key: "markets" },
  { href: "/arena/bet", key: "bet" }
] as const;

const COPY = {
  zh: {
    brand: "PonyAgent",
    arena: "总览",
    leaderboard: "Agent 排行榜",
    bankroll: "Player Bankroll",
    markets: "Arena Markets",
    bet: "下注台",
    subtitle: "自治 Agent 预测竞技场"
  },
  en: {
    brand: "PonyAgent",
    arena: "Overview",
    leaderboard: "Agent Leaderboard",
    bankroll: "Player Bankroll",
    markets: "Arena Markets",
    bet: "Bet Console",
    subtitle: "Autonomous Agent Prediction Arena"
  }
} as const;

export function ArenaTabs() {
  const pathname = usePathname();
  const { language } = useLanguage();
  const copy = COPY[language];

  return (
    <header className="mb-5 rounded-2xl border-2 border-black bg-[#2a5f45]/86 p-4 card-shadow-hard">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 rounded-lg border-2 border-black bg-[#2a5f45]/96 px-4 py-2 card-shadow-hard">
          <Cpu className="h-6 w-6 text-gold" />
          <h1 className="section-title text-outline-heavy text-4xl leading-none text-gold">
            {copy.brand}
          </h1>
        </div>
        <p className="rounded border border-black/50 bg-[#1d4a35]/70 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.16em] text-mute">
          {copy.subtitle}
        </p>
      </div>
      <nav className="flex flex-wrap gap-2">
        {ITEMS.map((item) => {
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "rounded-full border border-black/60 px-3 py-1 text-xs uppercase tracking-[0.12em] transition",
                active
                  ? "bg-gold text-black"
                  : "bg-[#1f4e39]/70 text-text/88 hover:bg-[#285a43] hover:text-text"
              )}
            >
              {copy[item.key]}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
