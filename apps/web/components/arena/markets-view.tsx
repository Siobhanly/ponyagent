"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, LineChart, Search, Users } from "lucide-react";
import type { MarketDto } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";
import { ArenaTabs } from "@/components/arena/arena-tabs";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Card, CardTitle } from "@/components/ui/card";
import { clampPercent, fmtToken, fmtUtcShort } from "@/lib/utils";

interface MarketsViewProps {
  markets: MarketDto[];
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

const COPY = {
  zh: {
    title: "Arena Markets",
    subtitle: "按分类与热度检索问题市场，快速跳转下注",
    market: "市场",
    closes: "截止",
    yes: "是",
    no: "否",
    pool: "池子",
    source: "证据来源",
    toBet: "去下注台",
    quickBet: "快捷下注",
    category: "分类",
    allCategory: "全部分类",
    sortBy: "排序",
    search: "搜索问题、标签",
    sortHot: "热度优先",
    sortTime: "按时间",
    sortParticipants: "按人数",
    sortAmount: "按金额",
    participants: "人数",
    amount: "金额",
    results: "结果"
  },
  en: {
    title: "Arena Markets",
    subtitle: "Search and rank markets by category, momentum, and size",
    market: "Market",
    closes: "closes",
    yes: "Yes",
    no: "No",
    pool: "pool",
    source: "source evidence",
    toBet: "Open Bet Console",
    quickBet: "Quick Bet",
    category: "Category",
    allCategory: "All Categories",
    sortBy: "Sort",
    search: "Search question or tags",
    sortHot: "Hot Score",
    sortTime: "Time",
    sortParticipants: "Participants",
    sortAmount: "Amount",
    participants: "Participants",
    amount: "Amount",
    results: "Results"
  }
} as const;

type SortKey = "hot" | "time" | "participants" | "amount";
const ALL_CATEGORY = "__all__";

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

function getMarketCategory(market: MarketDto): string {
  return market.category?.trim() || market.tags[0] || "General";
}

function getMarketAmount(market: MarketDto): number {
  const volume = toNumeric(market.volume);
  if (volume > 0) {
    return volume;
  }
  return toNumeric(market.yesPool) + toNumeric(market.noPool);
}

function getHotScore(market: MarketDto): number {
  if (typeof market.hotScore === "number") {
    return market.hotScore;
  }
  return toNumeric(market.volume24h) + getMarketAmount(market) * 0.2 + toNumeric(market.participants) * 60;
}

export function MarketsView({ markets }: MarketsViewProps) {
  const { language } = useLanguage();
  const copy = COPY[language];
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState(ALL_CATEGORY);
  const [sortBy, setSortBy] = useState<SortKey>("hot");

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const market of markets) {
      set.add(getMarketCategory(market));
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [markets]);

  const visibleMarkets = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();
    const filtered = markets.filter((market) => {
      const marketCategory = getMarketCategory(market);
      if (category !== ALL_CATEGORY && marketCategory !== category) {
        return false;
      }
      if (!normalizedSearch) {
        return true;
      }
      const haystack = [market.title, market.resolutionCriteria, marketCategory, ...market.tags]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedSearch);
    });

    filtered.sort((a, b) => {
      if (sortBy === "time") {
        return new Date(a.closesAt).getTime() - new Date(b.closesAt).getTime();
      }
      if (sortBy === "participants") {
        return toNumeric(b.participants) - toNumeric(a.participants);
      }
      if (sortBy === "amount") {
        return getMarketAmount(b) - getMarketAmount(a);
      }
      return getHotScore(b) - getHotScore(a);
    });

    return filtered;
  }, [category, markets, search, sortBy]);

  return (
    <main className="mx-auto min-h-screen max-w-7xl px-4 pb-14 pt-7 md:px-8">
      <ArenaTabs />

      <section className="mb-5 rounded-2xl border-2 border-black bg-[#245a42]/82 p-5 card-shadow-hard">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <LineChart className="h-5 w-5 text-gold" />
            <h2 className="section-title text-5xl leading-none">{copy.title}</h2>
          </div>
          <Link
            href="/arena/bet"
            className="rounded-full border border-black/60 bg-gold px-4 py-2 text-xs uppercase tracking-[0.14em] text-black"
          >
            {copy.toBet}
          </Link>
        </div>
        <p className="mt-2 text-sm text-mute">{copy.subtitle}</p>

        <div className="mt-4 grid gap-3 lg:grid-cols-[1.4fr,0.8fr,0.8fr,auto]">
          <label className="relative block">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-mute" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={copy.search}
              className="pl-8"
            />
          </label>

          <select
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            className="arena-select h-10 rounded-md px-3 text-sm"
          >
            <option value={ALL_CATEGORY} className="bg-[#163a2b]">
              {copy.category}: {copy.allCategory}
            </option>
            {categories.map((option) => (
              <option key={option} value={option} className="bg-[#163a2b]">
                {copy.category}: {option}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value as SortKey)}
            className="arena-select h-10 rounded-md px-3 text-sm"
          >
            <option value="hot" className="bg-[#163a2b]">
              {copy.sortBy}: {copy.sortHot}
            </option>
            <option value="time" className="bg-[#163a2b]">
              {copy.sortBy}: {copy.sortTime}
            </option>
            <option value="participants" className="bg-[#163a2b]">
              {copy.sortBy}: {copy.sortParticipants}
            </option>
            <option value="amount" className="bg-[#163a2b]">
              {copy.sortBy}: {copy.sortAmount}
            </option>
          </select>

          <Badge className="justify-center border-gold/60 text-gold">
            {copy.results}: {visibleMarkets.length}
          </Badge>
        </div>
      </section>

      <section className="grid gap-4">
        {visibleMarkets.map((market) => {
          const p = probabilityFromPools(market.yesPool, market.noPool);
          const marketCategory = getMarketCategory(market);
          const participants = Math.max(0, Math.round(toNumeric(market.participants)));
          const amount = getMarketAmount(market);
          return (
            <Card key={market.id} className="space-y-4 p-5 card-shadow-hard">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Badge className="border-gold/60 text-gold">{marketCategory}</Badge>
                  {market.tags.slice(0, 3).map((tag) => (
                    <Badge key={tag}>{tag}</Badge>
                  ))}
                </div>
                <Badge className="border-white/40 text-text">
                  {copy.closes} {fmtUtcShort(market.closesAt)}
                </Badge>
              </div>
              <CardTitle className="question-title text-[clamp(2rem,4vw,4.5rem)]">{market.title}</CardTitle>
              <p className="text-sm leading-relaxed text-mute">{market.resolutionCriteria}</p>

              <div className="grid gap-2 text-xs text-mute md:grid-cols-3">
                <div className="rounded border border-black/45 bg-[#1f4d38]/60 px-2 py-1">
                  {copy.market}: {marketCategory}
                </div>
                <div className="inline-flex items-center gap-1 rounded border border-black/45 bg-[#1f4d38]/60 px-2 py-1">
                  <Users className="h-3.5 w-3.5" /> {copy.participants}: {fmtToken(participants)}
                </div>
                <div className="rounded border border-black/45 bg-[#1f4d38]/60 px-2 py-1">
                  {copy.amount}: {fmtToken(amount)}
                </div>
              </div>

              <div className="market-meter h-3 overflow-hidden rounded-full">
                <div className="market-meter-yes h-full" style={{ width: `${p.yes}%` }} />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg border border-data/45 bg-data/10 p-3">
                  <p className="text-[11px] uppercase tracking-[0.15em] text-data">{copy.yes}</p>
                  <p className="section-title text-3xl leading-none">{p.yes.toFixed(1)}%</p>
                  <p className="text-xs text-mute">{fmtToken(market.yesPool)} {copy.pool}</p>
                </div>
                <div className="rounded-lg border border-alpha/45 bg-alpha/10 p-3">
                  <p className="text-[11px] uppercase tracking-[0.15em] text-alpha">{copy.no}</p>
                  <p className="section-title text-3xl leading-none">{p.no.toFixed(1)}%</p>
                  <p className="text-xs text-mute">{fmtToken(market.noPool)} {copy.pool}</p>
                </div>
              </div>
              <Link
                href={market.sourceUrl}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs underline-offset-4 hover:underline"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
                {copy.source}
              </Link>
              <Link
                href={`/arena/bet?market=${encodeURIComponent(market.id)}`}
                className="ml-3 inline-flex items-center gap-1 rounded-full border border-black/60 bg-gold px-3 py-1 text-xs uppercase tracking-[0.12em] text-black"
              >
                {copy.quickBet}
              </Link>
            </Card>
          );
        })}
      </section>
    </main>
  );
}
