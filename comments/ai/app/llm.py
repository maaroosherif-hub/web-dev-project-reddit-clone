# ============================================================================
# The ONE place that talks to Claude (Anthropic's official Python SDK).
# The graph only calls ClaudeModerator.create(...), so the tests can swap in a
# fake that returns ready-made answers (no API key, no cost).
# ============================================================================
import os

import anthropic

MODEL = os.environ.get("MODERATION_MODEL", "claude-opus-5-5")

# The final answer must be JSON in exactly this shape (structured outputs).
VERDICT_SCHEMA = {
    "type": "object",
    "properties": {
        "flagged": {"type": "boolean"},
        "rule": {"type": "string"},  # "" when not flagged
        "reason": {"type": "string"},
    },
    "required": ["flagged", "rule", "reason"],
    "additionalProperties": False,
}


class ClaudeModerator:
    def __init__(self, client: anthropic.Anthropic | None = None, model: str = MODEL):
        # anthropic.Anthropic() finds the credentials itself: ANTHROPIC_API_KEY,
        # or an `ant auth login` profile. Never write a key in the code.
        # timeout: Express gives up after 30 s, so don't wait longer than that.
        self.client = client or anthropic.Anthropic(timeout=25.0, max_retries=1)
        self.model = model

    def create(self, system: str, messages: list, tools: list):
        return self.client.beta.messages.create(
            model=self.model,
            max_tokens=4096,
            system=system,
            messages=messages,
            tools=tools,
            # Opus 5.5 always thinks; "adaptive" lets it think only as much as it needs.
            thinking={"type": "adaptive"},
            # low effort: this is a quick yes/no check that runs on every comment.
            output_config={"effort": "low", "format": {"type": "json_schema", "schema": VERDICT_SCHEMA}},
            # If the model declines a request, the API retries it on a fallback model.
            betas=["server-side-fallback-2026-07-01"],
            fallbacks="default",
        )
