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
import { deletePost, getPost, removeCommunityPost } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import './PostPage.css';
import { PostSummary } from '../../components/ai/PostSummary/PostSummary.jsx';

// /r/:name/comments/:postId — one post, with its comments under it (Baher).
export function PostPage() {
  const { postId } = useParams();
  const { user } = useAuth(); // who is logged in (null for a guest)

  const [post, setPost] = useState(null);
  const [error, setError] = useState('');
  const [isEditing, setIsEditing] = useState(false);

  // The confirm window: which action it asks about ('delete' | 'remove'), or null = closed.
  const [confirming, setConfirming] = useState(null);
  const [isWorking, setIsWorking] = useState(false);
  const [actionError, setActionError] = useState('');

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

  const isGone = post.isDeleted || post.isRemoved;

  // The ⋯ menu's options. The server decides canEdit / canDelete / canModerate
  // (it knows who you are) and checks again on every action: this only hides buttons.
  const menuItems = [];
  // Text and image posts can edit their text (not the title or the image).
  if (post.canEdit && (post.type === 'text' || post.type === 'image')) {
    menuItems.push({ label: 'Edit', onClick: () => setIsEditing(true) });
  }
  if (post.canDelete) {
    menuItems.push({ label: 'Delete', danger: true, onClick: () => setConfirming('delete') });
  }
  // Moderators of this community. A post that is already gone has nothing to remove.
  if (post.canModerate && !isGone) {
    menuItems.push({ label: 'Remove (moderator)', danger: true, onClick: () => setConfirming('remove') });
  }

  // What the confirm window says for each action.
  const CONFIRM = {
    delete: {
      title: 'Delete post?',
      text: "Your post's title and text will be hidden from everyone. The comments stay. This can't be undone.",
      button: 'Delete',
    },
    remove: {
      title: 'Remove post?',
      text: "This post breaks the community's rules. Its title and text will be hidden from everyone, and it leaves the community's feed.",
      button: 'Remove',
    },
  };

  function closeConfirm() {
    if (isWorking) return; // don't close halfway through
    setConfirming(null);
    setActionError('');
  }

  async function handleConfirm() {
    setIsWorking(true);
    setActionError('');
    try {
      if (confirming === 'delete') {
        // Our route answers with the post as everyone now sees it ("[deleted]").
        setPost(await deletePost(post.id));
      } else {
        // Taher's moderator route only answers { id, isRemoved },
        // so we load the post again to show "[removed by moderators]".
        await removeCommunityPost(post.community.name, post.id);
        setPost(await getPost(post.id));
      }
      setConfirming(null);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setIsWorking(false); // runs after success AND failure, so the spinner always stops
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
      {/* AI post summarization */}
      {user && !isGone && !isEditing && (
        <PostSummary key={post.id} postId={post.id} />
      )}

      {/* One window for both actions: `confirming` says which one. */}
      <Modal isOpen={confirming !== null} onClose={closeConfirm} title={CONFIRM[confirming]?.title}>
        <p className="post-page-confirm-text">{CONFIRM[confirming]?.text}</p>
        {actionError && <p className="post-page-confirm-error">{actionError}</p>}
        <div className="post-page-confirm-actions">
          <Button variant="secondary" onClick={closeConfirm} disabled={isWorking}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleConfirm} loading={isWorking}>
            {CONFIRM[confirming]?.button}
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
