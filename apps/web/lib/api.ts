export interface MarketDto {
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

export interface AgentDto {
  id: string;
  handle: string;
  name: string;
  personality: string;
  strategySummary: string;
  bankroll: string;
  shareSupply: string;
  winRateBps: number;
  roiBps: number;
  totalPnl: string;
  totalWagered: string;
  betsPlaced: number;
  betsWon: number;
  betsLost: number;
  _count?: { bets: number; stakes: number };
}

export interface DemoUserDto {
  id: string;
  walletAddress: string;
  displayName: string;
  balance: string;
}

export interface AgentBetDto {
  id: string;
  marketId: string;
  side: "YES" | "NO";
  amount: string;
  payout?: string;
  status: "OPEN" | "SETTLED" | "VOIDED";
  rationale: string;
  confidenceBps: number;
  createdAt: string;
  settledAt?: string;
}

export interface AgentStakeDto {
  id: string;
  principal: string;
  shares: string;
  user: {
    id: string;
    displayName: string;
    walletAddress: string;
  };
}

export interface AgentDetailDto extends AgentDto {
  bets: AgentBetDto[];
  stakes: AgentStakeDto[];
}

export interface StakeActionResult {
  sharesMinted?: string;
  sharesBurned?: string;
}

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8787";

async function fetchJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {})
    },
    cache: "no-store"
  });
  if (!response.ok) {
    const body = await response.text().catch(() => "");
    throw new Error(
      `Request failed: ${response.status} ${path}${body ? ` | ${body.slice(0, 240)}` : ""}`
    );
  }
  return (await response.json()) as T;
}

export async function getMarkets(): Promise<MarketDto[]> {
  return fetchJson<MarketDto[]>("/markets?status=OPEN");
}

export async function getAgents(): Promise<AgentDto[]> {
  return fetchJson<AgentDto[]>("/agents");
}

export async function getAgentLogs(): Promise<{ lines: string[] }> {
  return fetchJson("/agents/logs/feed");
}

export async function getAgentById(id: string): Promise<AgentDetailDto> {
  return fetchJson<AgentDetailDto>(`/agents/${id}`);
}

export async function postStake(input: {
  userId: string;
  agentId: string;
  amount: string;
}): Promise<StakeActionResult> {
  return fetchJson<StakeActionResult>("/staking/stake", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function postRedeem(input: {
  userId: string;
  agentId: string;
  amount: string;
}): Promise<StakeActionResult> {
  return fetchJson<StakeActionResult>("/staking/redeem", {
    method: "POST",
    body: JSON.stringify(input)
  });
}

export async function getDemoUser(): Promise<DemoUserDto> {
  return fetchJson("/staking/demo-user");
}
