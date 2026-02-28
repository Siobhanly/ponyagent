"use client";

import { useMemo } from "react";
import { useLanguage } from "@/components/i18n/language-provider";

export function LogStream({ lines }: { lines: string[] }) {
  const merged = useMemo(() => lines.slice(0, 18), [lines]);
  const { language } = useLanguage();
  const title = language === "zh" ? "思考弹幕" : "Thought Barrage";

  return (
    <div className="terminal-card h-[380px] overflow-auto rounded-2xl p-4">
      <p className="section-title sticky top-0 z-10 mb-3 bg-[#173e2d]/95 pb-2 text-xl text-electric">
        {title}
      </p>
      <div className="space-y-2 font-mono text-xs leading-relaxed text-mute">
        {merged.map((line, i) => (
          <div
            key={`${line}-${i}`}
            className="rounded border border-black/40 bg-[#1e4e39]/60 px-2 py-1 break-words"
          >
            {line}
          </div>
        ))}
      </div>
    </div>
  );
}
