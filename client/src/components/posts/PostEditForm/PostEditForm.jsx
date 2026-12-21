import { useState } from 'react';
import { MarkdownEditor } from '../MarkdownEditor/MarkdownEditor.jsx';
import { Button } from '../../ui/Button/Button.jsx';
import { updatePost } from '../../../api/api.js';
import './PostEditForm.css';

// The box that replaces a post's text while its author edits it.
//   onSaved(updatedPost)  the server accepted the change
//   onCancel()            close without saving
export function PostEditForm({ post, onSaved, onCancel }) {
  // Starts with the current text, so the author changes it instead of retyping it.
  const [body, setBody] = useState(post.body);
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      onSaved(await updatePost(post.id, body));
    } catch (err) {
      setError(err.message); // e.g. "You can only edit your own posts"
      setIsSaving(false);
    }
  }

  return (
    <form className="post-edit-form" onSubmit={handleSubmit}>
      <MarkdownEditor
        label="Edit your post"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={40000}
        autoFocus
      />
      {error && <p className="post-edit-form-error">{error}</p>}
      <div className="post-edit-form-actions">
        <Button variant="secondary" size="sm" onClick={onCancel} disabled={isSaving}>
          Cancel
        </Button>
        <Button type="submit" size="sm" loading={isSaving}>
          Save
        </Button>
      </div>
    </form>
  );
}
