"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Radio } from "lucide-react";
import { getAgentLogs } from "@/lib/api";
import { useLanguage } from "@/components/i18n/language-provider";

interface LiveIntelFeedProps {
  initialLines: string[];
  compact?: boolean;
}

const MAX_LINES = 80;

export function LiveIntelFeed({ initialLines, compact = false }: LiveIntelFeedProps) {
  const { language } = useLanguage();
  const [lines, setLines] = useState<string[]>(initialLines);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setLines(initialLines);
    setLastUpdated(Date.now());
  }, [initialLines]);

  useEffect(() => {
    const id = setInterval(async () => {
      try {
        const next = await getAgentLogs();
        if (next.lines.length > 0) {
          setLines((prev) => {
            const merged = [...prev, ...next.lines];
            const deduped: string[] = [];
            for (const line of merged) {
              if (deduped[deduped.length - 1] !== line) {
                deduped.push(line);
              }
            }
            return deduped.slice(-MAX_LINES);
          });
          setLastUpdated(Date.now());
        }
      } catch {
        // Ignore polling failures to keep UI responsive.
      }
    }, 2500);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [lines]);

  const recent = useMemo(() => lines.slice(-MAX_LINES), [lines]);

  const copy =
    language === "zh"
      ? {
          title: "实时判断流",
          live: "实时",
          updated: "最近更新",
          empty: "等待 Agent 新判断..."
        }
      : {
          title: "Live Agent Intelligence",
          live: "LIVE",
          updated: "Updated",
          empty: "Waiting for fresh agent thoughts..."
        };

  return (
    <div className="terminal-card rounded-2xl p-4 card-shadow-hard">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="section-title text-3xl leading-none">{copy.title}</p>
        <div className="inline-flex items-center gap-2 rounded-full border border-black/60 bg-[#1b4a35]/75 px-3 py-1 text-[10px] uppercase tracking-[0.15em]">
          <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-alpha" />
          <Radio className="h-3.5 w-3.5 text-gold" />
          {copy.live}
        </div>
      </div>
      <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.14em] text-mute">
        {copy.updated} {lastUpdated ? new Date(lastUpdated).toLocaleTimeString() : "--:--:--"}
      </p>
      <div
        ref={scrollRef}
        className={`overflow-auto rounded-lg border border-black/45 bg-[#163a2b]/72 p-2 ${compact ? "h-[300px]" : "h-[420px]"}`}
      >
        {recent.length === 0 && <p className="px-2 py-1 text-xs text-mute">{copy.empty}</p>}
        <div className="space-y-2 font-mono text-xs leading-relaxed">
          {recent.map((line, index) => (
            <div
              key={`${line}-${index}`}
              className="rounded border border-black/40 bg-[#1e4d39]/70 px-2 py-1 text-text/90"
            >
              {line}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
