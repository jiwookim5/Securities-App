from __future__ import annotations

import os
from pathlib import Path
from secrets import compare_digest

from fastapi import Depends, Header, HTTPException
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.graph import chat_graph
from app.llm import get_gemini_router
from app.models import AIChatResponse, ChatRequest


load_dotenv(Path(__file__).resolve().parents[1] / ".env")


def allowed_origins() -> list[str]:
    raw = os.getenv("AI_ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
    return [origin.strip() for origin in raw.split(",") if origin.strip()]


def verify_shared_secret(x_ai_shared_secret: str | None = Header(default=None)) -> None:
    expected = os.getenv("AI_SHARED_SECRET")
    if not expected:
        return
    if not x_ai_shared_secret or not compare_digest(x_ai_shared_secret, expected):
        raise HTTPException(status_code=401, detail="AI runtime authentication failed")


app = FastAPI(title="AI Trading LangGraph Runtime", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict[str, object]:
    router = get_gemini_router()
    return {
        "ok": True,
        "graph": "compiled",
        "geminiEnabled": router.enabled,
        "model": router.model if router.enabled else None,
    }


@app.post("/chat", response_model=AIChatResponse, dependencies=[Depends(verify_shared_secret)])
async def chat(request: ChatRequest) -> AIChatResponse:
    result = await chat_graph.ainvoke(
        {
            "message": request.message,
            "snapshot": request.state,
            "trace": [],
        }
    )
    return AIChatResponse(
        message=result["assistant_message"],
        actions=result.get("actions", []),
        latestContext=result["latest_context"],
        source="langgraph",
        trace=result.get("trace", []),
    )
