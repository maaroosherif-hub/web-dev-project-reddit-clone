import { useSearchParams } from 'react-router';

// Search results. Placeholder: Team 2 builds the real one.
export function SearchPage() {
  // For the URL /search?q=cats, searchParams.get('q') returns 'cats'.
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  return <h1>Search results for "{q}"</h1>;
}
