# ============================================================================
# The agent's tools. Claude decides WHICH ones to call; we run them.
#
# get_community_rules is the RAG step (Retrieval-Augmented Generation):
# instead of judging with general knowledge only, Claude first RETRIEVES the
# rules of this exact community and judges the comment against them.
#
# The data comes from the request Express sent (Express read it from MongoDB),
# so this service never touches the database itself.
# ============================================================================

# Strict tools: Claude's input must match the schema exactly.
# None of these tools needs input: the comment being checked is already known.
NO_INPUT = {"type": "object", "properties": {}, "required": [], "additionalProperties": False}

TOOLS = [
    {
        "name": "get_community_rules",
        "description": "Returns the rules of the community the comment was posted in. Call this before deciding.",
        "input_schema": NO_INPUT,
        "strict": True,
    },
    {
        "name": "get_parent_comment",
        "description": "Returns the comment this one replies to, for context (sarcasm, quotes, an ongoing argument).",
        "input_schema": NO_INPUT,
        "strict": True,
    },
    {
        "name": "get_user_flag_history",
        "description": "Returns how many earlier comments by the same author were flagged.",
        "input_schema": NO_INPUT,
        "strict": True,
    },
]


def run_tool(name: str, request: dict) -> str:
    """Runs one tool and returns its result as text for Claude."""
    if name == "get_community_rules":
        rules = request["community"]["rules"]
        if not rules:
            return f'r/{request["community"]["name"]} has no rules of its own. Use the basic sitewide rules: no harassment, hate, threats or spam.'
        lines = [f'{i}. {r["title"]}: {r["description"]}' for i, r in enumerate(rules, start=1)]
        return f'Rules of r/{request["community"]["name"]}:\n' + "\n".join(lines)

    if name == "get_parent_comment":
        parent = request.get("parentBody")
        return f"<parent_comment>{parent}</parent_comment>" if parent else "This is a top-level comment (it replies to the post)."

    if name == "get_user_flag_history":
        return f'u/{request["author"]["username"]} has {request["author"]["flaggedCount"]} earlier flagged comment(s).'

    raise ValueError(f"Unknown tool: {name}")
