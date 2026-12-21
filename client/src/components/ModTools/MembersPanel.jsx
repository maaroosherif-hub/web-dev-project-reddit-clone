import { useEffect, useState } from 'react';
import { getMembers } from '../../api/api.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { Button } from '../ui/Button/Button.jsx';
import { Modal } from '../ui/Modal/Modal.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import { BanForm } from './BanForm.jsx';
import './ModTools.css';

// Everyone who joined, with a Ban button next to each one.
// Shows ids until the User model exists and the server can send usernames.
export function MembersPanel({ communityName }) {
  const [members, setMembers] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [banningId, setBanningId] = useState(''); // the user in the ban popup, '' = closed

  useEffect(() => {
    async function load() {
      try {
        setMembers(await getMembers(communityName));
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, [communityName]);

  function handleBanned(userId) {
    setMembers((prev) => prev.filter((member) => member.id !== userId));
    setBanningId('');
  }

  if (error) {
    return (
      <p className="mod-tools-error" role="alert">
        {error}
      </p>
    );
  }
  if (!members) return <Spinner />;

  return (
    <>
      <ul className="mod-tools-list">
        {members.map((member) => (
          <li key={member.id} className="mod-tools-item">
            <div className="mod-tools-item-info">
              <span className="mod-tools-user">{member.id}</span>
              <span className="mod-tools-note">Joined {timeAgo(member.joinedAt)}</span>
            </div>
            {member.isModerator ? (
              <span className="mod-tools-note">Moderator</span>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setBanningId(member.id)}>
                Ban
              </Button>
            )}
          </li>
        ))}
      </ul>

      <Modal isOpen={Boolean(banningId)} onClose={() => setBanningId('')} title="Ban user">
        <BanForm communityName={communityName} userId={banningId} onBanned={handleBanned} />
      </Modal>
    </>
  );
}
