# ============================================================================
# Step 1 of the graph: a fast keyword check, no AI.
# Catches only OBVIOUS cases (insults, spam phrases). Anything else goes to
# the AI agent, which understands context. This saves AI calls and still
# works when the AI is off.
# ============================================================================
import re

# (rule name used when the community has no matching rule, keywords that point to it, words in a rule title that match)
CHECKS = [
    (
        "Be civil",
        [r"\bidiots?\b", r"\bmorons?\b", r"\bstupid\b", r"\bloser\b", r"\bshut up\b", r"\bkys\b", r"\bkill yourself\b"],
        ["civil", "respect", "harass", "kind", "personal attack"],
    ),
    (
        "No spam",
        [r"\bbuy now\b", r"\bfree money\b", r"\bclick here\b", r"\bdm me for\b", r"\bcrypto giveaway\b", r"\bpromo code\b"],
        ["spam", "self-promotion", "advertis", "promotion"],
    ),
]


def find_rule(rules: list[dict], words: list[str], default: str) -> str:
    """Name the community's own rule if one matches (e.g. "Rule 2: Be respectful"), else a general name."""
    for rule in rules:
        title = rule["title"].lower()
        if any(word in title for word in words):
            return rule["title"]
    return default


def rules_check(body: str, rules: list[dict]) -> dict | None:
    """Returns a verdict if the comment obviously breaks a rule, else None (= not sure, ask the AI)."""
    text = body.lower()
    for default, patterns, title_words in CHECKS:
        for pattern in patterns:
            match = re.search(pattern, text)
            if match:
                return {
                    "flagged": True,
                    "rule": find_rule(rules, title_words, default),
                    "reason": f'Contains "{match.group(0)}".',
                }
    return None
