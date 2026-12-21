import { useEffect, useState } from 'react';
import { getBans, unbanUser } from '../../api/api.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import { BanForm } from './BanForm.jsx';
import './ModTools.css';

// The banned users, plus a form to ban someone by username.
export function BansPanel({ communityName }) {
  const [bans, setBans] = useState(null); // null = loading
  const [loadError, setLoadError] = useState('');
  const [unbanError, setUnbanError] = useState('');
  const [unbanningId, setUnbanningId] = useState('');

  useEffect(() => {
    async function load() {
      try {
        setBans(await getBans(communityName));
      } catch (err) {
        setLoadError(err.message);
      }
    }
    load();
  }, [communityName]);

  // Newest first, same order as the server.
  function handleBanned(ban) {
    setBans((prev) => [ban, ...prev]);
  }

  async function handleUnban(userId) {
    setUnbanError('');
    setUnbanningId(userId);
    try {
      await unbanUser(communityName, userId);
      setBans((prev) => prev.filter((ban) => ban.id !== userId));
    } catch (err) {
      setUnbanError(err.message);
    } finally {
      setUnbanningId('');
    }
  }

  if (loadError) {
    return (
      <p className="mod-tools-error" role="alert">
        {loadError}
      </p>
    );
  }
  if (!bans) return <Spinner />;

  return (
    <>
      <BanForm communityName={communityName} onBanned={handleBanned} />

      {unbanError && (
        <p className="mod-tools-error" role="alert">
          {unbanError}
        </p>
      )}

      {bans.length === 0 ? (
        <p className="mod-tools-note">Nobody is banned.</p>
      ) : (
        <ul className="mod-tools-list">
          {bans.map((ban) => (
            <li key={ban.id} className="mod-tools-item">
              <Avatar src={ban.avatarUrl} name={ban.username} size={32} />
              <div className="mod-tools-item-info">
                <span className="mod-tools-user">u/{ban.username}</span>
                <span className="mod-tools-note">
                  Banned {timeAgo(ban.bannedAt)}
                  {ban.reason && `: ${ban.reason}`}
                </span>
              </div>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleUnban(ban.id)}
                loading={unbanningId === ban.id}
                disabled={Boolean(unbanningId)}
              >
                Unban
              </Button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
