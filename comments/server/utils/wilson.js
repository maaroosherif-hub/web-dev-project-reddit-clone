// ============================================================================
// wilsonScore — the number we sort comments by for "Best".
//
// Why not just upvotes - downvotes?
//   Comment A: 2 up, 0 down    → score 2,  100% liked, but only 2 people voted
//   Comment B: 100 up, 5 down  → score 95, 95% liked by 105 people
// Sorting by ratio alone (A = 100%) puts A on top, which is wrong:
// 2 votes prove almost nothing.
//
// The Wilson score answers: "Given these votes, what is the LOWEST the real
// like-ratio could reasonably be?" (the lower bound of a 95% confidence
// interval). Few votes → lots of doubt → low score. Many votes → little doubt
// → score close to the real ratio. Reddit's "Best" sort uses this idea.
//
//   p = upvotes / total votes      (the observed like-ratio)
//   n = total votes
//   z = 1.96                       (how sure we want to be: 95%)
//
//   score = ( p + z²/2n − z·√( (p(1−p) + z²/4n) / n ) ) / ( 1 + z²/n )
//
// Result is between 0 and 1. A comment with no votes gets 0.
// ============================================================================

export function wilsonScore(upvotes, downvotes, z = 1.96) {
  const n = upvotes + downvotes;
  if (n === 0) return 0;

  const p = upvotes / n;
  const z2 = z * z;

  const center = p + z2 / (2 * n);
  const margin = z * Math.sqrt((p * (1 - p) + z2 / (4 * n)) / n);
  const scale = 1 + z2 / n;

  return (center - margin) / scale;
}
