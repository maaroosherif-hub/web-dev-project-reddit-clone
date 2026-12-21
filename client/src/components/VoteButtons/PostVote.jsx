import { useRef, useState } from 'react';
import { votePost } from '../../api/api.js';
import { useRequireLogin } from '../../context/authContext.js';
import { VoteButtons } from './VoteButtons.jsx';

// The ▲ score ▼ of one post, with the vote logic, so every page that shows a
// PostCard can vote (home, community, post page, profile, search, saved).
// post needs: id, score, userVote (1, -1 or null).
export function PostVote({ post }) {
  const [score, setScore] = useState(post.score);
  const [userVote, setUserVote] = useState(post.userVote ?? null);
  const [error, setError] = useState('');
  const latestRequest = useRef(0); // number of the newest vote request
  const requireLogin = useRequireLogin(); // logged out → opens the Log In popup instead

  // Click on an arrow: update the screen at once, then tell the server.
  function handleVote(clicked) {
    const oldVote = userVote ?? 0;
    const oldScore = score;
    const newVote = oldVote === clicked ? 0 : clicked; // clicking your own vote takes it back

    // Only the newest request may change the screen (fast double clicks).
    const requestNumber = latestRequest.current + 1;
    latestRequest.current = requestNumber;
    setError('');

    // 1. instant guess
    setScore(oldScore + (newVote - oldVote));
    setUserVote(newVote === 0 ? null : newVote);

    // 2. server answer replaces the guess, or we roll back
    votePost(post.id, newVote)
      .then((result) => {
        if (latestRequest.current !== requestNumber) return;
        setScore(result.score);
        setUserVote(result.userVote);
      })
      .catch((err) => {
        if (latestRequest.current !== requestNumber) return;
        setScore(oldScore);
        setUserVote(oldVote === 0 ? null : oldVote);
        setError(err.message);
      });
  }

  return (
    <span className="post-vote" title={error ? `Couldn't save your vote: ${error}` : undefined}>
      <VoteButtons
        score={score}
        userVote={userVote}
        onVote={(value) => requireLogin(() => handleVote(value))}
        direction="row"
      />
      {error && (
        <span className="post-vote-error" role="alert">
          Vote not saved
        </span>
      )}
    </span>
  );
}
