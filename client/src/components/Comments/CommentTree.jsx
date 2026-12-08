import { CommentItem } from './CommentItem.jsx';

// Renders a list of comments. Each CommentItem renders its own replies with
// ANOTHER CommentTree, one level deeper. That is the recursion:
//
//   CommentTree (depth 0)
//     CommentItem c1
//       CommentTree (depth 1)       ← c1.replies
//         CommentItem c2
//           CommentTree (depth 2)   ← c2.replies
//             ...
//
// Base case: a comment with no replies renders no CommentTree, so it stops.
//
// `viewer` = who is looking (current user, moderator or not).
// `actions` = the functions that change comments (reply, edit, delete, remove).
// Both are passed down unchanged to every level.
export function CommentTree({ comments, depth = 0, viewer, actions }) {
  return (
    <ul className="comment-tree">
      {comments.map((comment) => (
        <li key={comment.id} className="comment-tree-item">
          <CommentItem comment={comment} depth={depth} viewer={viewer} actions={actions} />
        </li>
      ))}
    </ul>
  );
}
