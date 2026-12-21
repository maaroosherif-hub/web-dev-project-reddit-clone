import { useState } from 'react';
import { banUser } from '../../api/api.js';
import { Button } from '../ui/Button/Button.jsx';
import { Input } from '../ui/Input/Input.jsx';
import './ModTools.css';

// Bans one user, with an optional reason.
// member: who to ban (from the members list). Leave it out to show a field for
// typing a username (you can ban someone who never joined).
// onBanned(ban): called with the server's answer { id, username, avatarUrl, reason, bannedAt }.
export function BanForm({ communityName, member, onBanned }) {
  const [typedName, setTypedName] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const username = typedName.trim();

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setIsSaving(true);
    try {
      const who = member ? { userId: member.id } : { username };
      const ban = await banUser(communityName, who, reason.trim());
      setTypedName('');
      setReason('');
      onBanned(ban);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <form className="mod-tools-form" onSubmit={handleSubmit}>
      {member ? (
        <p className="mod-tools-user">u/{member.username}</p>
      ) : (
        <Input
          label="Username"
          placeholder="e.g. marwan"
          value={typedName}
          onChange={(event) => setTypedName(event.target.value)}
        />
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
        <Button type="submit" variant="danger" loading={isSaving} disabled={!member && !username}>
          Ban user
        </Button>
      </div>
    </form>
  );
}
