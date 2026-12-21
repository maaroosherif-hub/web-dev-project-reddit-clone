import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { deleteDraft, getDrafts } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Modal } from '../../components/ui/Modal/Modal.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import { timeAgo } from '../../utils/timeAgo.js';
import './DraftsPage.css';

// /drafts: my unpublished posts (slice 6). Only I can see them.
// Continue → back to the Create page with the draft filled in, where Post publishes it.
export function DraftsPage() {
  const { user, openAuthModal } = useAuth();
  const [drafts, setDrafts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  // The draft waiting for "Delete?" confirmation (null = no popup).
  const [toDelete, setToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');

  useEffect(() => {
    if (!user) return; // a guest sees "Log in" below
    let ignore = false;
    getDrafts()
      .then((data) => {
        if (!ignore) setDrafts(data);
      })
      .catch((err) => {
        if (!ignore) setError(err.message);
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [user]);

  function closeConfirm() {
    setToDelete(null);
    setDeleteError('');
  }

  // Deleting a draft is REAL and can't be undone, so we ask first.
  async function handleDelete() {
    setIsDeleting(true);
    setDeleteError('');
    try {
      await deleteDraft(toDelete.id);
      setDrafts((prev) => prev.filter((d) => d.id !== toDelete.id));
      closeConfirm();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  }

  if (!user) {
    return (
      <PageLayout>
        <h1 className="drafts-page-title">Drafts</h1>
        <p>Log in to see your drafts.</p>
        <Button onClick={() => openAuthModal('login')}>Log In</Button>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <h1 className="drafts-page-title">Drafts</h1>
      <p className="drafts-page-intro">Only you can see your drafts.</p>

      {isLoading && <Spinner />}
      {error && <p className="drafts-page-error">Couldn't load your drafts: {error}</p>}

      {!isLoading && !error && drafts.length === 0 && (
        <div className="drafts-page-empty">
          <p>No drafts yet. Use "Save draft" when creating a post.</p>
          <Link to="/submit">Create a post</Link>
        </div>
      )}

      <ul className="drafts-page-list">
        {drafts.map((draft) => (
          <li key={draft.id} className="drafts-page-item">
            <div className="drafts-page-info">
              <span
                className={
                  draft.title ? 'drafts-page-name' : 'drafts-page-name drafts-page-untitled'
                }
              >
                {draft.title || '(no title)'}
              </span>
              <span className="drafts-page-meta">
                {draft.community ? `r/${draft.community.name}` : 'No community'} •{' '}
                {draft.type === 'link' ? 'Link' : 'Text'} • saved {timeAgo(draft.updatedAt)}
              </span>
            </div>
            <div className="drafts-page-actions">
              <Link className="drafts-page-continue" to={`/submit?draft=${draft.id}`}>
                Continue
              </Link>
              <Button variant="secondary" size="sm" onClick={() => setToDelete(draft)}>
                Delete
              </Button>
            </div>
          </li>
        ))}
      </ul>

      <Modal isOpen={toDelete !== null} onClose={closeConfirm} title="Delete draft?">
        <p>This draft will be gone for good. This can't be undone.</p>
        {deleteError && <p className="drafts-page-error">{deleteError}</p>}
        <div className="drafts-page-confirm-actions">
          <Button variant="secondary" onClick={closeConfirm} disabled={isDeleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={handleDelete} loading={isDeleting}>
            Delete
          </Button>
        </div>
      </Modal>
    </PageLayout>
  );
}
