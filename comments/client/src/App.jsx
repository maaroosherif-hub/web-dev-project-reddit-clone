import { useState } from 'react';
import { CommentSection } from './components/Comments/CommentSection.jsx';
import { setMockSession } from './api/api.js';
import './App.css';

// PRACTICE PAGE ONLY. In the real app the comment section sits inside Omar's
// PostPage, and the user comes from Team 2's login. Here a small toolbar lets
// us switch who is "logged in" and which post we look at, to test every case.

const viewers = {
  loggedOut: { label: 'Logged out', user: null, isModerator: false },
  baher: { label: 'baher', user: { id: 'u1', username: 'baher' }, isModerator: false },
  moderator: { label: 'baher (moderator)', user: { id: 'u1', username: 'baher' }, isModerator: true },
  omar: { label: 'omar', user: { id: 'u2', username: 'omar' }, isModerator: false },
};

const posts = {
  p1: 'Post with comments',
  'p-empty': 'Post with no comments',
  'p-error': 'Server error',
};

setMockSession(viewers.baher);

export default function App() {
  const [viewerKey, setViewerKey] = useState('baher');
  const [postId, setPostId] = useState('p1');
  const viewer = viewers[viewerKey];

  function changeViewer(key) {
    setMockSession(viewers[key]); // tell the mock "server" who is logged in
    setViewerKey(key);
  }

  return (
    <div className="app">
      <div className="app-devbar">
        <strong>Practice toolbar</strong>
        <label>
          Viewer
          <select value={viewerKey} onChange={(event) => changeViewer(event.target.value)}>
            {Object.entries(viewers).map(([key, v]) => (
              <option key={key} value={key}>{v.label}</option>
            ))}
          </select>
        </label>
        <label>
          Post
          <select value={postId} onChange={(event) => setPostId(event.target.value)}>
            {Object.entries(posts).map(([key, label]) => (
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

        <CommentSection postId={postId} currentUser={viewer.user} isModerator={viewer.isModerator} />
      </main>
    </div>
  );
}
