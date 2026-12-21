import { useState } from 'react';
import { Routes, Route } from 'react-router';
import { useAuth } from './context/authContext.js';
import { Spinner } from './components/ui/Spinner/Spinner.jsx';
import { Navbar } from './components/Navbar/Navbar.jsx';
import { LeftSidebar } from './components/LeftSidebar/LeftSidebar.jsx';
import { DevUserBar } from './components/DevUserBar/DevUserBar.jsx';
import { HomePage } from './pages/HomePage/HomePage.jsx';
import { CommunityPage } from './pages/CommunityPage/CommunityPage.jsx';
import { ModToolsPage } from './pages/ModToolsPage/ModToolsPage.jsx';
import { PostPage } from './pages/PostPage/PostPage.jsx';
import { CreatePostPage } from './pages/CreatePostPage/CreatePostPage.jsx';
import { ProfilePage } from './pages/ProfilePage/ProfilePage.jsx';
import { SearchPage } from './pages/SearchPage/SearchPage.jsx';
import { SavedPage } from './pages/SavedPage/SavedPage.jsx';
import { DraftsPage } from './pages/DraftsPage/DraftsPage.jsx';
import { ChatPage } from './pages/ChatPage/ChatPage.jsx';
import { SettingsPage } from './pages/SettingsPage/SettingsPage.jsx';
import { ResetPasswordPage } from './pages/ResetPasswordPage/ResetPasswordPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage.jsx';
import { UiPreviewPage } from './pages/UiPreviewPage/UiPreviewPage.jsx';
import './App.css';

// The page frame:
//   Navbar on top, LeftSidebar on the left, the current page in <main>.
// Navbar and LeftSidebar sit OUTSIDE <Routes>, so they stay on every page;
// only the part inside <main> changes when the URL changes.
export default function App() {
  // Is the phone drawer open? This lives here, in the parent, because TWO
  // children need it: Navbar opens it (☰), LeftSidebar shows and closes it.
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  // Goes up by 1 when the user creates, joins or leaves a community, so the
  // sidebar knows it has to load its list again.
  const [communitiesVersion, setCommunitiesVersion] = useState(0);
  const refreshCommunities = () => setCommunitiesVersion((version) => version + 1);

  // Who is logged in (Team 2). While the saved token is checked (a moment), show
  // only a spinner, so pages don't load once as a guest and then again as you.
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="app-loading">
        <Spinner />
      </div>
    );
  }

  return (
    <>
      {/* DEV ONLY until Team 2's login exists: pick which test user you are. */}
      {import.meta.env.DEV && <DevUserBar />}
      <Navbar onMenuClick={() => setIsDrawerOpen((open) => !open)} />
      {/* key: when it changes (log in, log out), React rebuilds everything inside,
          so the sidebar and the page load their data again as the new user. */}
      <div className="app-body" key={user?.id ?? 'guest'}>
        <LeftSidebar
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          communitiesVersion={communitiesVersion}
          onCommunityCreated={refreshCommunities}
        />
        <main className="app-main">
          {/* The map of the site: each Route says "this URL → this page". */}
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/r/:name" element={<CommunityPage onMembershipChange={refreshCommunities} />} />
            <Route path="/r/:name/mod" element={<ModToolsPage />} />
            <Route path="/r/:name/comments/:postId" element={<PostPage />} />
            <Route path="/submit" element={<CreatePostPage />} />
            <Route path="/u/:username" element={<ProfilePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/saved" element={<SavedPage />} />
            <Route path="/drafts" element={<DraftsPage />} />
            <Route path="/chat" element={<ChatPage />} />
            <Route path="/chat/:chatId" element={<ChatPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            {/* Dev-only page showing every UI piece (hidden in the deployed site). */}
            {import.meta.env.DEV && <Route path="/dev/ui" element={<UiPreviewPage />} />}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </main>
      </div>
    </>
  );
}
