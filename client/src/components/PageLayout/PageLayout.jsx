import './PageLayout.css';

// The middle column, plus an optional right column (desktop only).
// Usage in a page: <PageLayout aside={<AboutBox />}>...page content...</PageLayout>
export function PageLayout({ children, aside }) {
  return (
    <div className="page-layout">
      <div className="page-layout-content">{children}</div>
      {aside && <aside className="page-layout-aside">{aside}</aside>}
    </div>
  );
}
