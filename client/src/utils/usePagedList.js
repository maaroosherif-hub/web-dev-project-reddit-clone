import { useEffect, useState } from 'react';

// Loads a list page by page with a "Load more" button: the same steps as SavedPage,
// written once so the profile's Posts and Comments tabs can share them.
//
// loadPage(page) must return a promise of { items, hasMore }.
// Give the component that uses this a key (e.g. key={username}), so the list
// starts again from page 1 when the user changes.
//
// Returns { items, isLoading, error, hasMore, loadMore, retry }.
export function usePagedList(loadPage) {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(1); // the page we want
  const [hasMore, setHasMore] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadKey, setReloadKey] = useState(0); // bump it to load again ("Try again")

  useEffect(() => {
    let ignore = false; // set when the component leaves the page, or before the next load

    async function load() {
      setIsLoading(true);
      setError('');
      try {
        const data = await loadPage(page);
        if (ignore) return;
        // Add the new page under the old ones, skipping any item we already have.
        setItems((prev) => [...prev, ...data.items.filter((item) => !prev.some((p) => p.id === item.id))]);
        setHasMore(data.hasMore);
      } catch (err) {
        if (!ignore) setError(err.message);
      } finally {
        if (!ignore) setIsLoading(false);
      }
    }

    load();
    return () => {
      ignore = true;
    };
    // loadPage is left out on purpose: it's a new function on every render,
    // and we only want to load when the page number changes or on "Try again".
  }, [page, reloadKey]);

  return {
    items,
    isLoading,
    error,
    hasMore,
    loadMore: () => setPage((current) => current + 1),
    retry: () => setReloadKey((key) => key + 1),
  };
}
