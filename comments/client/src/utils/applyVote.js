// Vote helpers for the frontend. Pure functions (no React, no fetch), so they
// are easy to test: npm run test:vote

// Reddit-style click: clicking the arrow you already chose takes the vote back,
// clicking the other arrow switches sides.
//   current 0,  click ▲ → 1      current 1,  click ▲ → 0
//   current 1,  click ▼ → -1     current -1, click ▼ → 0
export function nextVote(current, clicked) {
  return current === clicked ? 0 : clicked;
}

// Returns a COPY of the comment as it will look after voting `newVote`.
// Used to update the screen at once ("optimistic update"), before the server
// answers. The server does the same maths (voteDelta in the controller).
export function applyVote(comment, newVote) {
  const old = comment.myVote ?? 0;
  return {
    ...comment,
    myVote: newVote,
    upvotes: comment.upvotes + Number(newVote === 1) - Number(old === 1),
    downvotes: comment.downvotes + Number(newVote === -1) - Number(old === -1),
  };
}
