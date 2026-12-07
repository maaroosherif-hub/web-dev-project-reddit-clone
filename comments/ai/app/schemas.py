# ============================================================================
# What goes IN and OUT of POST /moderate.
# Pydantic checks the JSON for us: a wrong shape gets a 422 before our code runs.
# Express builds this request (server/utils/moderation.js).
# ============================================================================
from typing import Literal

from pydantic import BaseModel, Field


class Rule(BaseModel):
    # Same shape as the Communities team's rules: { title, description }.
    title: str = Field(max_length=100)
    description: str = Field(default="", max_length=500)


class Community(BaseModel):
    name: str
    rules: list[Rule] = Field(default_factory=list, max_length=15)  # Reddit allows up to 15


class Author(BaseModel):
    username: str
    flaggedCount: int = 0  # how many of this user's comments were flagged before


class ModerateRequest(BaseModel):
    commentId: str
    body: str = Field(max_length=10000)
    community: Community
    parentBody: str | None = None  # the comment this one replies to (None = top level)
    author: Author


class ModerateResponse(BaseModel):
    flagged: bool
    rule: str | None = None  # which rule it breaks, e.g. "Be civil"
    reason: str = ""  # one sentence a moderator can read
    source: Literal["rules", "ai", "none"]  # who decided: the keyword check, Claude, or nobody (AI off/failed)
