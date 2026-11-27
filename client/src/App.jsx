import { useState } from 'react';
import { Routes, Route } from 'react-router';
import { Navbar } from './components/Navbar/Navbar.jsx';
import { LeftSidebar } from './components/LeftSidebar/LeftSidebar.jsx';
import { HomePage } from './pages/HomePage/HomePage.jsx';
import { CommunityPage } from './pages/CommunityPage/CommunityPage.jsx';
import { PostPage } from './pages/PostPage/PostPage.jsx';
import { CreatePostPage } from './pages/CreatePostPage/CreatePostPage.jsx';
import { ProfilePage } from './pages/ProfilePage/ProfilePage.jsx';
import { SearchPage } from './pages/SearchPage/SearchPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage.jsx';
import './App.css';

// Page frame:
//   ┌──────────── Navbar ────────────┐
//   │ LeftSidebar │  <main> (page)   │
//   └─────────────┴──────────────────┘
// Navbar and LeftSidebar sit OUTSIDE <Routes>, so they stay on every page.
// Only the part inside <main> changes when the URL changes.
//
// <Routes> looks at the current URL and shows the first <Route> that matches.
// ":something" in a path is a URL parameter, read in the page with useParams().
// "*" matches anything else, so it must be the 404 page.
export default function App() {
  // Is the sidebar drawer open? (Only used on phones.)
  // The state lives here, in the parent, because TWO children need it:
  // Navbar opens the drawer, LeftSidebar shows it and closes it.
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <>
      <Navbar onMenuClick={() => setIsDrawerOpen((open) => !open)} />
      <div className="app-body">
        <LeftSidebar isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
        <main className="app-main">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/r/:communityName" element={<CommunityPage />} />
            <Route path="/r/:communityName/comments/:postId" element={<PostPage />} />
            <Route path="/submit" element={<CreatePostPage />} />
            <Route path="/u/:username" element={<ProfilePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
