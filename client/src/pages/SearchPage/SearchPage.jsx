import { useSearchParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

// Search results. Placeholder: Team 2 builds the real one.
export function SearchPage() {
  // For the URL /search?q=cats, searchParams.get('q') returns 'cats'.
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  return (
    <PageLayout>
      <h1>Search results for "{q}"</h1>
    </PageLayout>
  );
}
