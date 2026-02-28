"use client";

import { Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/i18n/language-provider";

export function LanguageToggle() {
  const { language, setLanguage } = useLanguage();

  return (
    <div className="card-shadow-hard flex items-center gap-1 rounded-full border-2 border-black bg-[#2f6249]/92 p-1 backdrop-blur">
      <span className="rounded-full bg-black/25 px-2 py-1 text-mute">
        <Languages className="h-3.5 w-3.5" />
      </span>
      <button
        type="button"
        onClick={() => setLanguage("zh")}
        className={cn(
          "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] transition",
          language === "zh" ? "bg-gold text-black" : "text-text/80 hover:text-text"
        )}
      >
        中文
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={cn(
          "rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] transition",
          language === "en" ? "bg-gold text-black" : "text-text/80 hover:text-text"
        )}
      >
        EN
      </button>
    </div>
  );
}
