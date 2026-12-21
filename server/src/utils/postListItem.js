// The short shape of a post in a list (community page, Saved page).
// Same fields as one post from /api/posts/:id, so PostCard can show it.
// community = { id, name, iconUrl } of the post's community.
export function toPostListItem(post, community) {
  return {
    id: post.id,
    type: post.type,
    title: post.title,
    body: post.body,
    imageUrl: post.imageUrl,
    url: post.url,
    linkPreview: post.linkPreview ?? null,
    community: { id: community.id, name: community.name, iconUrl: community.iconUrl },
    author: { id: post.author.toString(), username: null }, // no User model yet
    score: post.score,
    commentCount: post.commentCount,
    isEdited: post.isEdited,
    createdAt: post.createdAt,
    updatedAt: post.updatedAt,
  };
}
