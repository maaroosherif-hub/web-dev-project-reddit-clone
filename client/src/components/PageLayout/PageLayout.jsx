import './PageLayout.css';

// The middle + right columns of a page. (The left column is the LeftSidebar,
// which App.jsx shows on every page.)
//
// Usage in a page:
//   <PageLayout aside={<CommunityAbout />}>
//     ...posts...
//   </PageLayout>
//
// Props:
//   children → the main content (feed, post, profile...)
//   aside    → optional right-hand box. Shown only on desktop (1200px+).
export function PageLayout({ children, aside }) {
  return (
    <div className="page-layout">
      <div className="page-layout-content">{children}</div>
      {aside && <aside className="page-layout-aside">{aside}</aside>}
    </div>
  );
}
