import Parser from "rss-parser";
import type { OracleCandidate } from "@ponymarket/shared";
import { logger } from "../utils/logger";

const parser = new Parser();

const FEEDS = [
  "https://www.theverge.com/rss/index.xml",
  "https://techcrunch.com/feed/",
  "https://www.reuters.com/world/rss"
];

function toMarketTitle(headline: string): string {
  const cleaned = headline.replace(/\s+/g, " ").trim();
  const clipped = cleaned.length > 96 ? `${cleaned.slice(0, 93)}...` : cleaned;
  return `Will this headline be confirmed by primary sources before expiry: "${clipped}"?`;
}

export async function ingestOracleCandidates(limit = 6): Promise<OracleCandidate[]> {
  const entries: OracleCandidate[] = [];

  for (const feed of FEEDS) {
    try {
      const parsed = await parser.parseURL(feed);
      for (const item of parsed.items.slice(0, 6)) {
        if (!item.title || !item.link) {
          continue;
        }
        const closesAt = new Date(Date.now() + 1000 * 60 * 60 * 12);
        entries.push({
          title: toMarketTitle(item.title),
          resolutionCriteria:
            "Resolve YES if at least two independent credible sources confirm the event before close. Otherwise NO.",
          sourceUrl: item.link,
          closesAt,
          confidence: 0.52,
          tags: ["ai", "breaking", "oracle-auto"]
        });
      }
    } catch (error) {
      logger.warn({ error, feed }, "Failed to ingest RSS feed");
    }
  }

  const deduped = new Map<string, OracleCandidate>();
  for (const candidate of entries) {
    deduped.set(candidate.title.toLowerCase(), candidate);
  }

  return Array.from(deduped.values()).slice(0, limit);
}

