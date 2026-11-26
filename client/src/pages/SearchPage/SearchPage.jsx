import { useSearchParams } from 'react-router';

// Search results, e.g. /search?q=react (built later in B12).
export function SearchPage() {
  // useSearchParams() reads the "?q=..." part of the URL (query parameters).
  const [searchParams] = useSearchParams();
  const query = searchParams.get('q') || '';

  return <h1>Search results for "{query}"</h1>;
}
