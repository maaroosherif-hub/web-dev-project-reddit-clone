import { Link } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

// Shown for any URL that matches no other route.
export function NotFoundPage() {
  return (
    <PageLayout>
      <h1>Page not found</h1>
      <Link to="/">Go home</Link>
    </PageLayout>
  );
}
