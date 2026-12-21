import { useEffect, useState } from 'react';
import { getMembers } from '../../api/api.js';
import { timeAgo } from '../../utils/timeAgo.js';
import { Avatar } from '../ui/Avatar/Avatar.jsx';
import { Button } from '../ui/Button/Button.jsx';
import { Modal } from '../ui/Modal/Modal.jsx';
import { Spinner } from '../ui/Spinner/Spinner.jsx';
import { BanForm } from './BanForm.jsx';
import './ModTools.css';

// Everyone who joined, with a Ban button next to each one.
export function MembersPanel({ communityName }) {
  const [members, setMembers] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [banning, setBanning] = useState(null); // the member in the ban popup, null = closed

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

  function handleBanned(ban) {
    setMembers((prev) => prev.filter((member) => member.id !== ban.id));
    setBanning(null);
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
            <Avatar src={member.avatarUrl} name={member.username} size={32} />
            <div className="mod-tools-item-info">
              <span className="mod-tools-user">u/{member.username}</span>
              <span className="mod-tools-note">Joined {timeAgo(member.joinedAt)}</span>
            </div>
            {member.isModerator ? (
              <span className="mod-tools-note">Moderator</span>
            ) : (
              <Button variant="danger" size="sm" onClick={() => setBanning(member)}>
                Ban
              </Button>
            )}
          </li>
        ))}
      </ul>

      <Modal isOpen={Boolean(banning)} onClose={() => setBanning(null)} title="Ban user">
        {banning && <BanForm communityName={communityName} member={banning} onBanned={handleBanned} />}
      </Modal>
    </>
  );
}
