# ============================================================================
# The OpenAI option (official `openai` Python SDK, Chat Completions).
#
# The graph (graph.py) was written for Claude's message format. Instead of
# changing the graph, this adapter TRANSLATES in both directions:
#   graph  -> OpenAI : Claude-style messages and tools become OpenAI ones
#   OpenAI -> graph  : OpenAI's answer is returned in the shape the graph reads
#                      (.stop_reason, .content blocks of type "text"/"tool_use")
# So the graph, the tools and the tests are the same for both AIs; only this
# file and llm.py know which company's API is used.
#
# The key comes from OPENAI_API_KEY (comments/ai/.env, never committed).
# ============================================================================
import json
import os
from types import SimpleNamespace as NS

from openai import OpenAI

from .llm import VERDICT_SCHEMA

MODEL = os.environ.get("OPENAI_MODEL", "gpt-4o-mini")


def to_openai_tools(tools: list) -> list:
    """Claude tool {name, description, input_schema} -> OpenAI function tool."""
    return [
        {
            "type": "function",
            "function": {
                "name": t["name"],
                "description": t["description"],
                "parameters": t["input_schema"],
                "strict": True,
            },
        }
        for t in tools
    ]


def to_openai_messages(system: str, messages: list) -> list:
    """Claude-style conversation -> OpenAI chat messages."""
    out = [{"role": "system", "content": system}]
    for m in messages:
        content = m["content"]
        if isinstance(content, str):  # the first user message: the comment
            out.append({"role": m["role"], "content": content})
        elif m["role"] == "assistant":  # the AI's turn: text and/or tool calls
            text = "".join(b.text for b in content if b.type == "text")
            calls = [
                {"id": b.id, "type": "function", "function": {"name": b.name, "arguments": json.dumps(b.input)}}
                for b in content
                if b.type == "tool_use"
            ]
            msg = {"role": "assistant", "content": text or None}
            if calls:
                msg["tool_calls"] = calls
            out.append(msg)
        else:  # our tool results: OpenAI wants one "tool" message per result
            for r in content:
                out.append({"role": "tool", "tool_call_id": r["tool_use_id"], "content": r["content"]})
    return out


def to_graph_response(completion):
    """OpenAI's answer -> the shape graph.py reads (same as Claude's)."""
    choice = completion.choices[0]
    message = choice.message
    if message.refusal:  # the model declined to judge this comment
        return NS(stop_reason="refusal", content=[])

    blocks = []
    if message.content:
        blocks.append(NS(type="text", text=message.content))
    for call in message.tool_calls or []:
        try:
            args = json.loads(call.function.arguments or "{}")
        except json.JSONDecodeError:
            args = {}
        blocks.append(NS(type="tool_use", id=call.id, name=call.function.name, input=args))

    stop_reason = "tool_use" if message.tool_calls else ("max_tokens" if choice.finish_reason == "length" else "end_turn")
    return NS(stop_reason=stop_reason, content=blocks)


class OpenAIModerator:
    def __init__(self, client: OpenAI | None = None, model: str = MODEL):
        # OpenAI() reads OPENAI_API_KEY itself. Never write a key in the code.
        # timeout: Express gives up after 30 s, so don't wait longer than that.
        self.client = client or OpenAI(timeout=25.0, max_retries=1)
        self.model = model

    def create(self, system: str, messages: list, tools: list):
        completion = self.client.chat.completions.create(
            model=self.model,
            messages=to_openai_messages(system, messages),
            tools=to_openai_tools(tools),
            # The final answer must be JSON in exactly this shape (structured outputs).
            response_format={
                "type": "json_schema",
                "json_schema": {"name": "verdict", "schema": VERDICT_SCHEMA, "strict": True},
            },
            max_completion_tokens=1024,
        )
        return to_graph_response(completion)
