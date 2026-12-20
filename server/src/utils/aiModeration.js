// ============================================================================
// AI moderation: after a comment is saved, ask the Python microservice
// (comments/ai, FastAPI + LangGraph) whether a moderator should
// look at it. If yes, the comment gets isFlagged = true and a reason.
//
// Rules:
//   - It runs in the BACKGROUND, after the 201 reply: the user never waits for the AI.
//   - The AI only FLAGS. It never removes anything; a human moderator decides.
//   - If the AI is off, slow or broken, nothing happens. Comments always work.
//
// Turned on by the AI_URL setting (e.g. http://localhost:8001). Not set = off.
// ============================================================================
import mongoose from '../config/mongoose.js';

const TIMEOUT_MS = 30_000;

// Collects what the AI needs to judge the comment (the AI service has no database).
async function buildRequest(comment) {
  const Comment = mongoose.model('Comment');
  const post = await mongoose.model('Post').findById(comment.postId).select('community');
  const community = post && (await mongoose.model('Community').findById(post.community).select('name rules'));
  const parent = comment.parentId ? await Comment.findById(comment.parentId).select('body') : null;
  // The User model is Team 2's; until it exists the AI just gets "unknown".
  const author = mongoose.models.User ? await mongoose.models.User.findById(comment.author).select('username') : null;
  const flaggedCount = await Comment.countDocuments({ author: comment.author._id ?? comment.author, isFlagged: true, _id: { $ne: comment._id } });

  return {
    commentId: comment.id,
    body: comment.body,
    community: {
      name: community?.name ?? 'unknown',
      rules: (community?.rules ?? []).map((r) => ({ title: r.title, description: r.description ?? '' })),
    },
    parentBody: parent?.body || null,
    author: { username: author?.username ?? 'unknown', flaggedCount },
  };
}

// Asks the AI and saves its answer. Returns the answer (the tests use it), or null.
export async function moderateComment(comment) {
  const url = process.env.AI_URL;
  if (!url) return null;

  try {
    const res = await fetch(`${url}/moderate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await buildRequest(comment)),
      signal: AbortSignal.timeout(TIMEOUT_MS), // never wait forever
    });
    if (!res.ok) throw new Error(`AI service answered ${res.status}`);
    const verdict = await res.json();

    // Only touch a comment that is still visible: if it was deleted or removed
    // while the AI was thinking, the flag no longer matters.
    // An edit re-checks the comment, so a clean edit also clears an old flag.
    await mongoose.model('Comment').updateOne(
      { _id: comment._id, isDeleted: false, isRemoved: false, updatedAt: comment.updatedAt },
      {
        isFlagged: verdict.flagged,
        flagReason: verdict.flagged ? [verdict.rule, verdict.reason].filter(Boolean).join(' — ') : '',
      },
      { timestamps: false } // a flag is not an edit by the author
    );
    return verdict;
  } catch (err) {
    console.warn(`AI moderation skipped for comment ${comment.id}: ${err.message}`);
    return null;
  }
}

// Fire and forget: start the check and don't wait for it.
export function moderateInBackground(comment) {
  moderateComment(comment); // moderateComment catches its own errors, so this can't crash the server
}
