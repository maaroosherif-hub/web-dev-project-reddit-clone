import Vote from '../models/Vote.js';

// Adds `userVote` (1, -1 or null) to each post in the list, using ONE query.
export async function attachUserVotes(posts, userId) {
  if (!userId || posts.length === 0) {
    return posts.map((post) => ({ ...post, userVote: null }));
  }

  const votes = await Vote.find({
    user: userId,
    post: { $in: posts.map((post) => post.id) },
  });

  const valueByPost = new Map(votes.map((vote) => [String(vote.post), vote.value]));

  return posts.map((post) => ({
    ...post,
    userVote: valueByPost.get(String(post.id)) ?? null,
  }));
}