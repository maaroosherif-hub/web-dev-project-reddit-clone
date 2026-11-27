import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

// Home feed: shows posts from all communities (built later in O9).
export function HomePage() {
  return (
    <PageLayout aside={<p>Right sidebar (desktop only)</p>}>
      <h1>Home feed</h1>
    </PageLayout>
  );
}
