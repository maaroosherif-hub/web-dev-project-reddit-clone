import { Routes, Route } from 'react-router';
import { HomePage } from './pages/HomePage/HomePage.jsx';
import { CommunityPage } from './pages/CommunityPage/CommunityPage.jsx';
import { PostPage } from './pages/PostPage/PostPage.jsx';
import { CreatePostPage } from './pages/CreatePostPage/CreatePostPage.jsx';
import { ProfilePage } from './pages/ProfilePage/ProfilePage.jsx';
import { SearchPage } from './pages/SearchPage/SearchPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage.jsx';
import { UiPreviewPage } from './pages/UiPreviewPage/UiPreviewPage.jsx';

// The map of the site: each Route says "this URL → this page".
// ":name" is a variable part of the URL, read in the page with useParams().
// "*" catches every URL not listed above → the 404 page.
export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/r/:name" element={<CommunityPage />} />
      <Route path="/r/:name/comments/:postId" element={<PostPage />} />
      <Route path="/submit" element={<CreatePostPage />} />
      <Route path="/u/:username" element={<ProfilePage />} />
      <Route path="/search" element={<SearchPage />} />
      {/* Dev-only page showing every UI piece (hidden in the deployed site). */}
      {import.meta.env.DEV && <Route path="/dev/ui" element={<UiPreviewPage />} />}
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
