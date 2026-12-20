import { useState } from 'react';

const MAX_LENGTH = 10000; // same limit as the Comment model on the server

// One form reused for three jobs: a new comment, a reply, and editing.
// The parent decides what happens on submit by passing onSubmit.
//
// Props:
//   onSubmit(body)  async function; if it throws, the error is shown here
//   onCancel        optional; shows a Cancel button (replies and edits)
//   initialValue    starting text (used when editing)
//   submitLabel     button text: "Comment", "Reply", "Save"
export function CommentForm({
  onSubmit,
  onCancel,
  initialValue = '',
  submitLabel = 'Comment',
  placeholder = 'Add a comment',
  autoFocus = false,
}) {
  const [body, setBody] = useState(initialValue);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  const isEmpty = body.trim() === '';

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser from reloading the page
    if (isEmpty || isSubmitting) return;

    setIsSubmitting(true);
    setError('');
    try {
      await onSubmit(body.trim());
      if (!initialValue) setBody(''); // clear a new comment; an edit form closes instead
    } catch (err) {
      setError(err.message); // keep the text so the user doesn't lose it
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="comment-form" onSubmit={handleSubmit}>
      <textarea
        className="comment-form-input"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        placeholder={placeholder}
        maxLength={MAX_LENGTH}
        rows={3}
        autoFocus={autoFocus}
        disabled={isSubmitting}
        aria-label={placeholder}
      />
      {error && <p className="comment-form-error" role="alert">{error}</p>}
      <div className="comment-form-actions">
        {onCancel && (
          <button type="button" className="comment-button comment-button--ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="comment-button comment-button--primary" disabled={isEmpty || isSubmitting}>
          {isSubmitting ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
