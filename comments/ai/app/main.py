# ============================================================================
# The FastAPI app: the microservice Express calls.
#
# Run it (from the ai folder):
#   .venv\Scripts\python -m uvicorn app.main:app --port 8001
# Docs to try it in the browser: http://localhost:8001/docs
#
# Environment:
#   MODERATION_LLM=off   keyword check only, no Claude (no key needed)
#   MODERATION_MODEL     Claude model (default claude-opus-5-5)
# ============================================================================
import logging
import os

from fastapi import FastAPI

from .graph import build_graph, moderate
from .schemas import ModerateRequest, ModerateResponse

logging.basicConfig(level=logging.INFO)

llm = None
if os.environ.get("MODERATION_LLM", "on") != "off":
    from .llm import ClaudeModerator

    llm = ClaudeModerator()

graph = build_graph(llm)
app = FastAPI(title="Comments AI moderation")


@app.get("/health")
def health():
    return {"status": "ok", "ai": "on" if llm else "off", "model": llm.model if llm else None}


# A plain "def" (not async): FastAPI runs it in a worker thread, so a slow
# Claude call doesn't stop other requests.
@app.post("/moderate", response_model=ModerateResponse)
def moderate_comment(req: ModerateRequest):
    return moderate(graph, req.model_dump())
