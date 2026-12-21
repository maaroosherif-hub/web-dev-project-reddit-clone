import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import { CommentSection } from '../../components/Comments/CommentSection.jsx';
import { SaveButton } from '../../components/SaveButton/SaveButton.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import { getPost } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import './PostPage.css';

// /r/:name/comments/:postId — one post, with its comments under it (Baher).
export function PostPage() {
  const { postId } = useParams();
  const { user } = useAuth(); // who is logged in (null for a guest)

  const [post, setPost] = useState(null);
  const [error, setError] = useState('');

  // Load the post when the page opens, and again if the URL's postId changes.
  useEffect(() => {
    async function load() {
      setPost(null);
      setError('');
      try {
        setPost(await getPost(postId));
      } catch (err) {
        setError(err.message); // e.g. "Post not found"
      }
    }
    load();
  }, [postId]);

  if (error) {
    return (
      <PageLayout>
        <div className="post-page-message">
          <h1>{error}</h1>
          <Link to="/">Go home</Link>
        </div>
      </PageLayout>
    );
  }

  if (!post) {
    return (
      <PageLayout>
        <Spinner />
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <PostCard post={post} isFull actions={<SaveButton postId={post.id} />} />

      {/* Baher's comments. A guest (user = null) can read them but not write. */}
      <div className="post-page-comments">
        <CommentSection postId={post.id} currentUser={user} isModerator={post.canModerate} />
      </div>
    </PageLayout>
  );
}
