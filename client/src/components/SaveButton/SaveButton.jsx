import { useEffect, useState } from 'react';
import { getSavedState, savePost, unsavePost } from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import { Button } from '../ui/Button/Button.jsx';

// Save / Saved toggle for one post.
// isSaved: pass it when the list already knows (community page, Saved page).
// Leave it out and the button asks the server itself (post page).
// onChange(isSaved): called after the server accepted the change.
export function SaveButton({ postId, isSaved: initialSaved, onChange }) {
  const { user, openAuthModal } = useAuth(); // user is null for a guest
  const [isSaved, setIsSaved] = useState(initialSaved ?? false);
  const [isLoading, setIsLoading] = useState(initialSaved === undefined && Boolean(user));
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialSaved !== undefined || !user) return;
    let ignore = false;

    async function load() {
      try {
        const data = await getSavedState(postId);
        if (!ignore) setIsSaved(data.isSaved);
      } catch {
        // Not knowing just shows "Save". Clicking it still works.
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
  }, [postId, initialSaved, user]);

  async function handleClick() {
    if (!user) return openAuthModal('login');
    setError('');
    setIsSaving(true);
    try {
      const data = isSaved ? await unsavePost(postId) : await savePost(postId);
      setIsSaved(data.isSaved);
      onChange?.(data.isSaved);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={handleClick}
      loading={isSaving}
      disabled={isLoading}
      aria-pressed={isSaved}
      title={error || undefined}
    >
      {error ? "Couldn't save" : isSaved ? 'Saved' : 'Save'}
    </Button>
  );
}
