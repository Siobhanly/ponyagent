import { MarketStatus } from "@ponymarket/db";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { env } from "../config/env";
import { withRetry } from "../utils/retry";
import { logger } from "../utils/logger";

interface GammaEvent {
  slug?: string;
  title?: string;
  endDate?: string;
  description?: string;
  resolutionSource?: string;
  commentCount?: number | string;
  volume?: number | string;
  volume24hr?: number | string;
  updatedAt?: string;
  series?: Array<{
    title?: string;
    slug?: string;
  }>;
}

interface GammaMarket {
  id?: string | number;
  question?: string;
  description?: string;
  slug?: string;
  active?: boolean;
  closed?: boolean;
  endDate?: string;
  liquidity?: string | number;
  liquidityNum?: string | number;
  outcomes?: string | string[];
  outcomePrices?: string | string[];
  category?: string;
  volume?: string | number;
  volumeNum?: string | number;
  volume24hr?: string | number;
  updatedAt?: string;
  createdAt?: string;
  groupItemTitle?: string;
  groupItemThreshold?: string;
  events?: GammaEvent[];
}

interface ApiMarket {
  id: string;
  title: string;
  resolutionCriteria: string;
  sourceUrl: string;
  closesAt: string;
  status: "OPEN" | "RESOLVED" | "CANCELLED";
  resolvedOutcome?: "YES" | "NO";
  yesPool: string;
  noPool: string;
  tags: string[];
  category?: string;
  participants?: number;
  volume?: string;
  volume24h?: string;
  hotScore?: number;
  source?: "polymarket" | "local";
}

const execFileAsync = promisify(execFile);

function parseStringArray(input: string | string[] | undefined): string[] {
  if (!input) {
    return [];
  }
  if (Array.isArray(input)) {
    return input.map((value) => String(value));
  }
  try {
    const parsed = JSON.parse(input);
    if (Array.isArray(parsed)) {
      return parsed.map((value) => String(value));
    }
  } catch {
    // Ignore JSON parse errors and fall back to split.
  }
  return input
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
}

function toFiniteNumber(input: string | number | undefined): number | null {
  if (typeof input === "number") {
    return Number.isFinite(input) ? input : null;
  }
  if (typeof input === "string") {
    const parsed = Number(input);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function inferCategoryFromText(text: string): string {
  const normalized = text.toLowerCase();
  if (/(bitcoin|btc|ethereum|eth|solana|crypto|token|airdrop|defi|nft)/.test(normalized)) {
    return "Crypto";
  }
  if (
    /(trump|biden|election|senate|congress|president|republican|democrat|politic|government|tariff)/.test(
      normalized
    )
  ) {
    return "Politics";
  }
  if (/(ai|openai|anthropic|xai|grok|claude|gpt|llm|nvidia|tesla|apple|google|meta|microsoft)/.test(normalized)) {
    return "Technology";
  }
  if (/(nba|nfl|mlb|nhl|uefa|champions league|world cup|goal|match|final)/.test(normalized)) {
    return "Sports";
  }
  if (/(fed|inflation|cpi|interest rate|gdp|jobs report|earnings|ipo|stock)/.test(normalized)) {
    return "Macro";
  }
  if (/(war|ukraine|russia|china|israel|ceasefire|nato|un)/.test(normalized)) {
    return "World";
  }
  return "General";
}

function pickCategory(market: GammaMarket, event: GammaEvent | undefined): string {
  const explicit = market.category?.trim();
  if (explicit) {
    return explicit;
  }
  const seriesTitle = event?.series?.[0]?.title?.trim();
  if (seriesTitle) {
    return seriesTitle;
  }
  const eventTitle = event?.title?.trim();
  if (eventTitle) {
    return inferCategoryFromText(eventTitle);
  }
  return inferCategoryFromText(market.question ?? "");
}

function computeHotScore(input: {
  volume24h: number;
  liquidity: number;
  participants: number;
  closesAt: string;
  status: "OPEN" | "RESOLVED" | "CANCELLED";
}): number {
  if (input.status !== "OPEN") {
    return 0;
  }
  const closeTs = new Date(input.closesAt).getTime();
  const hoursToClose = Math.max(1, (closeTs - Date.now()) / (1000 * 60 * 60));
  const urgency = Math.max(0, 48 - Math.min(48, hoursToClose)) * 90;
  const score = input.volume24h * 0.42 + input.liquidity * 0.18 + input.participants * 320 + urgency;
  return Math.round(score);
}

function normalizeProbability(value: number): number {
  if (!Number.isFinite(value)) {
    return 0.5;
  }
  if (value < 0) {
    return 0;
  }
  if (value > 1) {
    return 1;
  }
  return value;
}

function toIsoOrFallback(input: string | undefined): string {
  if (!input) {
    return new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString();
  }
  const parsed = new Date(input);
  return Number.isNaN(parsed.getTime())
    ? new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString()
    : parsed.toISOString();
}

function toApiStatus(market: GammaMarket): "OPEN" | "RESOLVED" | "CANCELLED" {
  if (market.closed) {
    return "RESOLVED";
  }
  if (market.active) {
    return "OPEN";
  }
  return "CANCELLED";
}

function pickYesNoProbabilities(market: GammaMarket): { yesProb: number; noProb: number } {
  const outcomes = parseStringArray(market.outcomes).map((outcome) => outcome.toLowerCase());
  const prices = parseStringArray(market.outcomePrices).map((price) => Number(price));
  const yesIndex = outcomes.findIndex((outcome) => outcome === "yes");
  const noIndex = outcomes.findIndex((outcome) => outcome === "no");

  const yesRaw =
    yesIndex >= 0 && Number.isFinite(prices[yesIndex])
      ? prices[yesIndex]
      : Number.isFinite(prices[0])
        ? prices[0]
        : 0.5;
  const noRaw =
    noIndex >= 0 && Number.isFinite(prices[noIndex])
      ? prices[noIndex]
      : Number.isFinite(prices[1])
        ? prices[1]
        : 1 - yesRaw;

  const yesProb = normalizeProbability(yesRaw);
  const noProb = normalizeProbability(noRaw);

  if (yesProb + noProb === 0) {
    return { yesProb: 0.5, noProb: 0.5 };
  }
  const total = yesProb + noProb;
  return {
    yesProb: yesProb / total,
    noProb: noProb / total
  };
}

function buildApiMarket(market: GammaMarket): ApiMarket | null {
  if (!market.id || !market.question) {
    return null;
  }

  const event = market.events?.[0];
  const status = toApiStatus(market);
  const closeAt = toIsoOrFallback(market.endDate ?? event?.endDate);
  const { yesProb, noProb } = pickYesNoProbabilities(market);

  const liquidity =
    toFiniteNumber(market.liquidity) ??
    toFiniteNumber(market.liquidityNum) ??
    10000;
  const normalizedLiquidity = Math.max(1000, liquidity);
  const yesPool = Math.max(1, Math.round(normalizedLiquidity * yesProb));
  const noPool = Math.max(1, Math.round(normalizedLiquidity * noProb));

  const volume = Math.max(
    0,
    toFiniteNumber(market.volumeNum) ?? toFiniteNumber(market.volume) ?? toFiniteNumber(event?.volume) ?? normalizedLiquidity
  );
  const volume24h = Math.max(
    0,
    toFiniteNumber(market.volume24hr) ?? toFiniteNumber(event?.volume24hr) ?? 0
  );
  const participantsRaw = toFiniteNumber(event?.commentCount);
  const estimatedParticipants = Math.max(1, Math.round(Math.log10(volume + 10) * 20));
  const participants =
    participantsRaw !== null && participantsRaw > 0
      ? Math.max(1, Math.round(participantsRaw))
      : estimatedParticipants;
  const category = pickCategory(market, event);

  const eventSlug = event?.slug?.trim();
  const marketSlug = market.slug?.trim();
  const slug = eventSlug || marketSlug;
  const sourceUrl = slug
    ? `https://polymarket.com/event/${slug}`
    : `https://polymarket.com`;

  const description = market.description?.trim() || event?.description?.trim();
  const resolutionSource = event?.resolutionSource?.trim();
  const resolutionCriteria = [description, resolutionSource ? `Resolution source: ${resolutionSource}` : null]
    .filter((item): item is string => Boolean(item && item.length > 0))
    .join("\n\n");

  const tags = [category, event?.title, event?.series?.[0]?.title, market.groupItemTitle]
    .map((tag) => (typeof tag === "string" ? tag.trim() : ""))
    .filter((tag) => tag.length > 0)
    .filter((tag, index, list) => list.indexOf(tag) === index)
    .slice(0, 4);

  const hotScore = computeHotScore({
    volume24h,
    liquidity: normalizedLiquidity,
    participants,
    closesAt: closeAt,
    status
  });

  return {
    id: `pm-${market.id}`,
    title: market.question,
    resolutionCriteria:
      resolutionCriteria || "Resolves according to Polymarket official market rules.",
    sourceUrl,
    closesAt: closeAt,
    status,
    yesPool: String(yesPool),
    noPool: String(noPool),
    tags,
    category,
    participants,
    volume: volume.toFixed(2),
    volume24h: volume24h.toFixed(2),
    hotScore,
    source: "polymarket"
  };
}

export async function listPolymarketMarkets(status?: MarketStatus): Promise<ApiMarket[]> {
  const params = new URLSearchParams({
    limit: String(env.POLYMARKET_MARKETS_LIMIT)
  });

  if (status === MarketStatus.OPEN || !status) {
    params.set("active", "true");
    params.set("closed", "false");
  } else if (status === MarketStatus.RESOLVED) {
    params.set("closed", "true");
  } else if (status === MarketStatus.CANCELLED) {
    params.set("active", "false");
    params.set("closed", "false");
  }

  const url = `${env.POLYMARKET_GAMMA_API_URL.replace(/\/$/, "")}/markets?${params.toString()}`;

  let data: unknown;
  try {
    data = await withRetry(
      async () => {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => {
          controller.abort();
        }, env.POLYMARKET_REQUEST_TIMEOUT_MS);

        try {
          const response = await fetch(url, {
            method: "GET",
            headers: {
              "User-Agent": "ponymarket-api/0.1"
            },
            signal: controller.signal
          });

          if (!response.ok) {
            const body = await response.text().catch(() => "");
            throw new Error(
              `Polymarket gamma request failed: ${response.status}${body ? ` | ${body.slice(0, 140)}` : ""}`
            );
          }

          return (await response.json()) as unknown;
        } finally {
          clearTimeout(timeoutId);
        }
      },
      { attempts: 3, baseDelayMs: 400, factor: 2 }
    );
  } catch (error) {
    logger.warn({ error }, "Fetch path failed, trying curl fallback for Polymarket gamma");
    const timeoutSeconds = Math.max(5, Math.ceil(env.POLYMARKET_REQUEST_TIMEOUT_MS / 1000));
    const { stdout } = await execFileAsync(
      "curl",
      [
        "-fsSL",
        "--max-time",
        String(timeoutSeconds),
        "--connect-timeout",
        "8",
        "-H",
        "User-Agent: ponymarket-api/0.1",
        url
      ],
      {
        maxBuffer: 1024 * 1024 * 6
      }
    );
    data = JSON.parse(stdout);
  }

  if (!Array.isArray(data)) {
    throw new Error("Unexpected Polymarket gamma payload: expected array");
  }

  const mapped = data
    .map((item) => buildApiMarket(item as GammaMarket))
    .filter((item): item is ApiMarket => item !== null);

  logger.info({ count: mapped.length }, "Fetched markets from Polymarket gamma");
  return mapped;
}
