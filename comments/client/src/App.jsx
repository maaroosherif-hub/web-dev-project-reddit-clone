import { useEffect, useState } from 'react';
import { CommentSection } from './components/Comments/CommentSection.jsx';
import { USE_MOCK, setMockSession, getDevSession } from './api/api.js';
import './App.css';

// PRACTICE PAGE ONLY. In the real app the comment section sits inside Omar's
// PostPage, and the user comes from Team 2's login. Here a small toolbar lets
// us switch who is "logged in" and which post we look at, to test every case.
//
// USE_MOCK = true  → viewers and posts are fake, the mock decides permissions.
// USE_MOCK = false → the dev server gives us a real login token per viewer,
//                    and the REAL server decides who may do what.

const mockViewers = {
  loggedOut: { label: 'Logged out', user: null, isModerator: false },
  baher: { label: 'baher', user: { id: 'u1', username: 'baher' }, isModerator: false },
  moderator: { label: 'baher (moderator)', user: { id: 'u1', username: 'baher' }, isModerator: true },
  omar: { label: 'omar', user: { id: 'u2', username: 'omar' }, isModerator: false },
};
const mockPosts = { main: 'p1', empty: 'p-empty' };

// Turns the dev server's answer into the same shape as the mock data.
function fromDevSession(session) {
  const viewers = { loggedOut: { label: 'Logged out', user: null, isModerator: false, token: null } };
  for (const [key, v] of Object.entries(session.viewers)) {
    viewers[key] = { ...v, label: v.isModerator ? `${v.user.username} (moderator)` : v.user.username };
  }
  return { viewers, posts: session.posts };
}

const postChoices = [
  ['main', 'Post with comments'],
  ['busy', 'Post with a long thread'],
  ['empty', 'Post with no comments'],
  ['error', 'Server error'],
];

if (USE_MOCK) setMockSession(mockViewers.baher);

export default function App() {
  const [data, setData] = useState(USE_MOCK ? { viewers: mockViewers, posts: mockPosts } : null);
  const [setupError, setSetupError] = useState('');
  const [viewerKey, setViewerKey] = useState('baher');
  const [postKey, setPostKey] = useState('main');

  // Real API: fetch the sample users' tokens once.
  useEffect(() => {
    if (USE_MOCK) return;
    getDevSession()
      .then((session) => {
        const real = fromDevSession(session);
        localStorage.setItem('token', real.viewers.baher.token);
        setData(real);
      })
      .catch(() => setSetupError('Cannot reach the API. Start it with: npm run dev:server'));
  }, []);

  if (setupError) return <p className="app-setup">{setupError}</p>;
  if (!data) return <p className="app-setup">Connecting to the API…</p>;

  const viewer = data.viewers[viewerKey];
  // 'not-an-id' makes the real server answer 400, and the mock answer an error.
  const postId = postKey === 'error' ? (USE_MOCK ? 'p-error' : 'not-an-id') : data.posts[postKey];

  function changeViewer(key) {
    const next = data.viewers[key];
    if (USE_MOCK) {
      setMockSession(next); // tell the mock "server" who is logged in
    } else if (next.token) {
      localStorage.setItem('token', next.token); // api.js sends it on every request
    } else {
      localStorage.removeItem('token');
    }
    setViewerKey(key);
  }

  return (
    <div className="app">
      <div className="app-devbar">
        <strong>Practice toolbar</strong>
        <span className="app-mode">{USE_MOCK ? 'mock data' : 'real API'}</span>
        <label>
          Viewer
          <select value={viewerKey} onChange={(event) => changeViewer(event.target.value)}>
            {Object.entries(data.viewers).map(([key, v]) => (
              <option key={key} value={key}>{v.label}</option>
            ))}
          </select>
        </label>
        <label>
          Post
          <select value={postKey} onChange={(event) => setPostKey(event.target.value)}>
            {/* The long thread exists only on the real API (the dev server seeds it). */}
            {postChoices.filter(([key]) => key === 'error' || data.posts[key]).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </select>
        </label>
      </div>

      <main className="app-post">
        <p className="app-post-meta">r/webdev · Posted by u/omar · 6h ago</p>
        <h1 className="app-post-title">How I finally understood recursion with comment trees</h1>
        <p className="app-post-body">
          A fake post so we can see the comment section where it will really live, under a post.
        </p>

        {/* key: switching viewer starts the section fresh, so it reloads with the new login */}
        <CommentSection
          key={`${viewerKey}-${postId}`}
          postId={postId}
          currentUser={viewer.user}
          isModerator={viewer.isModerator}
        />
      </main>
    </div>
  );
}
