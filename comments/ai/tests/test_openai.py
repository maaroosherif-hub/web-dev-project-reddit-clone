# ============================================================================
# Tests for the OpenAI option, with a FAKE OpenAI client: no API key, no cost.
# They check the adapter translates both ways, so the SAME graph works with it.
# Run (from the ai folder):
#   .venv\Scripts\python -m pytest -q
# ============================================================================
import importlib
import json
from types import SimpleNamespace as NS

from openai.types.chat import ChatCompletion

from app.graph import build_graph, moderate
from app.llm_openai import OpenAIModerator

RULES = [{"title": "Be respectful", "description": "No insults or personal attacks."}]


def request(body):
    return {
        "commentId": "c1",
        "body": body,
        "community": {"name": "webdev", "rules": RULES},
        "parentBody": None,
        "author": {"username": "joe", "flaggedCount": 0},
    }


def completion(content=None, tool_calls=None, refusal=None, finish_reason="stop"):
    """A REAL openai ChatCompletion object (the SDK's own type), as the API would return."""
    message = {"role": "assistant", "content": content, "refusal": refusal}
    if tool_calls:
        message["tool_calls"] = tool_calls
    return ChatCompletion.model_validate(
        {
            "id": "chatcmpl-test",
            "object": "chat.completion",
            "created": 0,
            "model": "test-model",
            "choices": [{"index": 0, "message": message, "finish_reason": finish_reason, "logprobs": None}],
        }
    )


def tool_call(name, id="call_1"):
    return {"id": id, "type": "function", "function": {"name": name, "arguments": "{}"}}


class FakeOpenAI:
    """Looks like OpenAI(): client.chat.completions.create(...). Remembers what it was sent."""

    def __init__(self, *answers):
        self.answers = list(answers)
        self.sent = []
        self.chat = NS(completions=NS(create=self.create))

    def create(self, **kwargs):
        self.sent.append(kwargs)
        return self.answers.pop(0)


SUBTLE = "Honestly your opinion is worthless and so are you"


def test_openai_reads_the_rules_then_flags():
    fake = FakeOpenAI(
        completion(tool_calls=[tool_call("get_community_rules")], finish_reason="tool_calls"),
        completion(content=json.dumps({"flagged": True, "rule": "Be respectful", "reason": "Personal attack."})),
    )
    result = moderate(build_graph(OpenAIModerator(client=fake, model="test-model")), request(SUBTLE))
    assert result == {"flagged": True, "rule": "Be respectful", "reason": "Personal attack.", "source": "ai"}

    # 1st call: system prompt + the comment, our 3 tools in OpenAI's format, JSON answer required.
    first = fake.sent[0]
    assert first["model"] == "test-model"
    assert first["messages"][0]["role"] == "system"
    assert SUBTLE in first["messages"][1]["content"]
    assert [t["function"]["name"] for t in first["tools"]] == ["get_community_rules", "get_parent_comment", "get_user_flag_history"]
    assert first["response_format"]["json_schema"]["strict"] is True

    # 2nd call: the AI's tool call, then OUR tool result as a "tool" message with the same id.
    second = fake.sent[1]["messages"]
    assert second[2]["role"] == "assistant" and second[2]["tool_calls"][0]["id"] == "call_1"
    assert second[3]["role"] == "tool" and second[3]["tool_call_id"] == "call_1"
    assert "Be respectful" in second[3]["content"]


def test_openai_clean_comment_is_not_flagged():
    fake = FakeOpenAI(completion(content=json.dumps({"flagged": False, "rule": "", "reason": ""})))
    result = moderate(build_graph(OpenAIModerator(client=fake)), request("I disagree, React is easier."))
    assert result == {"flagged": False, "rule": None, "reason": "", "source": "ai"}


def test_openai_refusal_goes_to_a_human():
    fake = FakeOpenAI(completion(refusal="I can't help with that."))
    result = moderate(build_graph(OpenAIModerator(client=fake)), request(SUBTLE))
    assert result["flagged"] is True and result["source"] == "ai"


def test_openai_error_never_blocks_the_comment():
    class Broken:
        chat = NS(completions=NS(create=lambda **kw: (_ for _ in ()).throw(RuntimeError("network down"))))

    result = moderate(build_graph(OpenAIModerator(client=Broken())), request(SUBTLE))
    assert result["flagged"] is False and result["source"] == "none"


def test_obvious_insult_still_skips_the_ai():
    fake = FakeOpenAI()
    result = moderate(build_graph(OpenAIModerator(client=fake)), request("You are an idiot."))
    assert result["source"] == "rules" and fake.sent == []  # free keyword check, no OpenAI call


def test_openai_without_a_key_falls_back_to_keywords(monkeypatch):
    monkeypatch.setenv("AI_PROVIDER", "openai")
    monkeypatch.setenv("OPENAI_API_KEY", "")
    monkeypatch.delenv("MODERATION_LLM", raising=False)
    import app.main as main

    try:
        assert importlib.reload(main).llm is None  # the service still starts; only the keyword check runs
    finally:
        monkeypatch.undo()
        importlib.reload(main)  # put the app back the way the other tests expect it
