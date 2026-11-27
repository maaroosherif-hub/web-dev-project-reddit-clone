import { Routes, Route } from 'react-router';
import { Navbar } from './components/Navbar/Navbar.jsx';
import { HomePage } from './pages/HomePage/HomePage.jsx';
import { CommunityPage } from './pages/CommunityPage/CommunityPage.jsx';
import { PostPage } from './pages/PostPage/PostPage.jsx';
import { CreatePostPage } from './pages/CreatePostPage/CreatePostPage.jsx';
import { ProfilePage } from './pages/ProfilePage/ProfilePage.jsx';
import { SearchPage } from './pages/SearchPage/SearchPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage.jsx';

// The Navbar sits OUTSIDE <Routes>, so it stays on screen on every page.
// Only the part inside <main> changes when the URL changes.
//
// <Routes> looks at the current URL and shows the first <Route> that matches.
// ":something" in a path is a URL parameter, read in the page with useParams().
// "*" matches anything else, so it must be the 404 page.
export default function App() {
  return (
    <>
      {/* O3 will pass onMenuClick to open the sidebar drawer. */}
      <Navbar />
      <main>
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
    </>
  );
}
