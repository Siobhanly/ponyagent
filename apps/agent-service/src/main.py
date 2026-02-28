from __future__ import annotations

from typing import Literal, TypedDict

from fastapi import FastAPI
from pydantic import BaseModel, Field

try:
    from langgraph.graph import START, StateGraph
except Exception:  # pragma: no cover
    START = None
    StateGraph = None


class DecisionRequest(BaseModel):
    marketId: str
    title: str
    resolutionCriteria: str
    closesAt: str
    yesProbabilityBps: int = Field(ge=0, le=10000)
    noProbabilityBps: int = Field(ge=0, le=10000)
    bankroll: str
    personality: str
    contextSummary: str


class DecisionResponse(BaseModel):
    action: Literal["BET", "SKIP"]
    side: Literal["YES", "NO"]
    stake: str
    rationale: str
    confidenceBps: int


class VerifyRequest(BaseModel):
    prompt: str
    verifier: Literal["A", "B"] = "A"


class VerifyResponse(BaseModel):
    outcome: Literal["YES", "NO", "UNRESOLVED"]
    confidenceBps: int
    evidence: list[str]
    reasoning: str


class AgentState(TypedDict):
    edge_bps: int
    side: Literal["YES", "NO"]
    bankroll: int
    stake: int
    confidence: int
    rationale: str


def _edge_node(state: AgentState) -> AgentState:
    bankroll = state["bankroll"]
    edge = state["edge_bps"]
    stake = max(2500, min(int(bankroll * edge / 10000), 100000))
    state["stake"] = stake
    state["confidence"] = min(9500, 5500 + edge)
    return state


def _rationale_node(state: AgentState) -> AgentState:
    state["rationale"] = (
        "LangGraph policy: compute EV edge from implied odds and personality risk budget."
    )
    return state


def _build_graph():
    if StateGraph is None:
        return None
    graph = StateGraph(AgentState)
    graph.add_node("edge", _edge_node)
    graph.add_node("rationale", _rationale_node)
    graph.add_edge(START, "edge")
    graph.add_edge("edge", "rationale")
    return graph.compile()


DECISION_GRAPH = _build_graph()

app = FastAPI(title="Ponymarket Agent Service", version="0.1.0")


@app.get("/health")
def health():
    return {"ok": True, "langgraph": DECISION_GRAPH is not None}


@app.post("/decide", response_model=DecisionResponse)
def decide(req: DecisionRequest):
    yes = req.yesProbabilityBps
    side: Literal["YES", "NO"] = "YES" if yes <= 5000 else "NO"

    if "Aggressive" in req.personality:
        edge_bps = 1100
    elif "Conservative" in req.personality or "verifiable" in req.personality:
        edge_bps = 650
    else:
        edge_bps = 850

    base_state: AgentState = {
        "edge_bps": edge_bps,
        "side": side,
        "bankroll": int(req.bankroll),
        "stake": 0,
        "confidence": 5000,
        "rationale": ""
    }

    if DECISION_GRAPH is not None:
        state = DECISION_GRAPH.invoke(base_state)
    else:
        state = _rationale_node(_edge_node(base_state))

    action: Literal["BET", "SKIP"] = "BET" if state["bankroll"] >= 2500 else "SKIP"
    return DecisionResponse(
        action=action,
        side=state["side"],
        stake=str(state["stake"]),
        rationale=state["rationale"],
        confidenceBps=state["confidence"]
    )


@app.post("/verify", response_model=VerifyResponse)
def verify(req: VerifyRequest):
    txt = req.prompt.lower()
    yes_terms = ["announced", "released", "launched", "confirmed"]
    no_terms = ["denied", "cancelled", "not announced", "delayed"]
    y = sum(1 for term in yes_terms if term in txt)
    n = sum(1 for term in no_terms if term in txt)

    if y == n:
        return VerifyResponse(
            outcome="UNRESOLVED",
            confidenceBps=4300,
            evidence=[],
            reasoning="Verifier could not establish directional consensus from evidence."
        )
    if req.verifier == "B":
        y += 1 if "source" in txt else 0
    outcome: Literal["YES", "NO"] = "YES" if y > n else "NO"
    return VerifyResponse(
        outcome=outcome,
        confidenceBps=7100,
        evidence=[],
        reasoning=f"Verifier {req.verifier} lexical consensus model"
    )

