import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import { CommentSection } from '../../components/Comments/CommentSection.jsx';
import { PostEditForm } from '../../components/posts/PostEditForm/PostEditForm.jsx';
import { SaveButton } from '../../components/SaveButton/SaveButton.jsx';
import { Dropdown } from '../../components/ui/Dropdown/Dropdown.jsx';
import { Modal } from '../../components/ui/Modal/Modal.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import { deletePost, getPost } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import './PostPage.css';

// /r/:name/comments/:postId — one post, with its comments under it (Baher).
export function PostPage() {
  const { postId } = useParams();
  const { user } = useAuth(); // who is logged in (null for a guest)

  const [post, setPost] = useState(null);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // The "Delete post?" window.
  const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  // Load the post when the page opens, and again if the URL's postId changes.
  useEffect(() => {
    async function load() {
      setPost(null);
      setError('');
      setIsEditing(false);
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

  // The ⋯ menu's options. The server decides canEdit / canDelete (it knows who you are);
  // it checks again on every action, so this only hides buttons you can't use.
  const menuItems = [];
  if (post.canEdit && post.type === 'text') {
    menuItems.push({ label: 'Edit', onClick: () => setIsEditing(true) });
  }
  if (post.canDelete) {
    menuItems.push({ label: 'Delete', danger: true, onClick: () => setIsConfirmingDelete(true) });
  }
  const isGone = post.isDeleted || post.isRemoved;

  function closeDeleteWindow() {
    if (isDeleting) return; // don't close halfway through
    setIsConfirmingDelete(false);
    setDeleteError('');
  }

  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError('');
    try {
      // The server answers with the post as everyone now sees it ("[deleted]").
      setPost(await deletePost(post.id));
      setIsConfirmingDelete(false);
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  }

  // After saving, show the server's version (new text + "edited") without a refresh.
  function handleSaved(updatedPost) {
    setPost(updatedPost);
    setIsEditing(false);
  }

  return (
    <PageLayout>
      <PostCard
        post={post}
        isFull
        actions={isGone ? null : <SaveButton postId={post.id} />}
        menu={
          menuItems.length > 0 ? (
            <Dropdown trigger="⋯" label="Post options" items={menuItems} />
          ) : null
        }
        editor={
          isEditing ? (
            <PostEditForm post={post} onSaved={handleSaved} onCancel={() => setIsEditing(false)} />
          ) : null
        }
      />

      <Modal isOpen={isConfirmingDelete} onClose={closeDeleteWindow} title="Delete post?">
        <p className="post-page-confirm-text">
          Your post's title and text will be hidden from everyone. The comments stay. This can't be
          undone.
        </p>
        {deleteError && <p className="post-page-confirm-error">{deleteError}</p>}
        <div className="post-page-confirm-actions">
          <Button variant="secondary" onClick={closeDeleteWindow} disabled={isDeleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} loading={isDeleting}>
            Delete
          </Button>
        </div>
      </Modal>

      {/* Baher's comments. A guest (user = null) can read them but not write. */}
      <div className="post-page-comments">
        <CommentSection postId={post.id} currentUser={user} isModerator={post.canModerate} />
      </div>
    </PageLayout>
  );
}
