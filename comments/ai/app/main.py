# ============================================================================
# The FastAPI app: the microservice Express calls.
#
# Run it (from the ai folder):
#   .venv\Scripts\python -m uvicorn app.main:app --port 8001
# Docs to try it in the browser: http://localhost:8001/docs
#
# Environment (put it in comments/ai/.env, see .env.example; never commit .env):
#   AI_PROVIDER=claude   Claude (default): `ant auth login` or ANTHROPIC_API_KEY
#   AI_PROVIDER=openai   OpenAI: needs OPENAI_API_KEY
#   MODERATION_LLM=off   keyword check only, no AI (no key needed)
#   MODERATION_MODEL     Claude model (default claude-opus-5-5)
#   OPENAI_MODEL         OpenAI model (default gpt-4o-mini)
# ============================================================================
import logging
import os
from pathlib import Path

from dotenv import load_dotenv

# Read comments/ai/.env BEFORE anything looks at the environment.
load_dotenv(Path(__file__).resolve().parent.parent / ".env")

from fastapi import FastAPI  # noqa: E402

from .graph import build_graph, moderate  # noqa: E402
from .schemas import ModerateRequest, ModerateResponse  # noqa: E402

logging.basicConfig(level=logging.INFO)
log = logging.getLogger("moderation")

PROVIDER = os.environ.get("AI_PROVIDER", "claude").lower()


def make_llm():
    """The AI the agent uses, or None = keyword check only."""
    if os.environ.get("MODERATION_LLM", "on") == "off":
        return None
    if PROVIDER == "openai":
        if not os.environ.get("OPENAI_API_KEY"):
            log.warning("AI_PROVIDER=openai but OPENAI_API_KEY is not set: keyword check only")
            return None
        from .llm_openai import OpenAIModerator

        return OpenAIModerator()
    from .llm import ClaudeModerator

    return ClaudeModerator()


llm = make_llm()

graph = build_graph(llm)
app = FastAPI(title="Comments AI moderation")


@app.get("/health")
def health():
    return {
        "status": "ok",
        "ai": "on" if llm else "off",
        "provider": PROVIDER if llm else None,
        "model": llm.model if llm else None,
    }


# A plain "def" (not async): FastAPI runs it in a worker thread, so a slow
# AI call doesn't stop other requests.
@app.post("/moderate", response_model=ModerateResponse)
def moderate_comment(req: ModerateRequest):
    return moderate(graph, req.model_dump())
