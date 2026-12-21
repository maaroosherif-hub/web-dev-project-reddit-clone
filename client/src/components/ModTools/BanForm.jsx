import { useState } from 'react';
import { banUser } from '../../api/api.js';
import { Button } from '../ui/Button/Button.jsx';
import { Input } from '../ui/Input/Input.jsx';
import './ModTools.css';

// Bans one user, with an optional reason.
// userId: who to ban. Leave it out to show a field for typing the id
// (you can ban someone who never joined).
// onBanned(userId, reason): called after the server accepted the ban.
export function BanForm({ communityName, userId, onBanned }) {
  const [typedId, setTypedId] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const id = userId || typedId.trim();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      await banUser(communityName, id, reason.trim());
      setTypedId('');
      setReason('');
      onBanned(id, reason.trim());
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="mod-tools-form" onSubmit={handleSubmit}>
      {userId ? (
        <p className="mod-tools-user">{userId}</p>
      ) : (
        <Input label="User id" value={typedId} onChange={(event) => setTypedId(event.target.value)} />
      )}
      <Input
        label="Reason (optional)"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
        maxLength={200}
      />

      {error && (
        <p className="mod-tools-error" role="alert">
          {error}
        </p>
      )}

      <div className="mod-tools-actions">
        <Button type="submit" variant="danger" loading={isSaving} disabled={!id}>
          Ban user
        </Button>
      </div>
    </form>
  );
}
