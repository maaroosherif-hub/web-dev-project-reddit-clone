import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { searchCommunities, searchPosts } from '../../api/api.js';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import './SearchPage.css';
// Search results. Placeholder: Team 2 builds the real one.
export function SearchPage() {
  // For the URL /search?q=cats, searchParams.get('q') returns 'cats'.
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  const [communities, setCommunities] = useState([]);
  const [searchType, setSearchType] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState('');
  const [posts, setPosts] = useState([]);
  useEffect(() => {
    const query = q.trim();

    setCommunities([]);
    setPosts([]);
    setSearchError('');

    if (query.length < 2) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);

    async function loadResults() {
      try {
        const [communityData, postData] = await Promise.all([
          searchCommunities(query, controller.signal),
          searchPosts(query, controller.signal)
        ]);

        if (!controller.signal.aborted) {
          setCommunities(communityData.communities);
          setPosts(postData.posts);
        }

      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchError(error.message);
        }

      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    loadResults();

    return () => {
      controller.abort();
    };

  }, [q]);
  return (
    <PageLayout>
      <h1>Search results for "{q}"</h1>
      <div className="search-tabs">

        <button
          className={searchType === 'all' ? 'active' : ''}
          onClick={() => setSearchType('all')}
        >
          All
        </button>

        <button
          className={searchType === 'posts' ? 'active' : ''}
          onClick={() => setSearchType('posts')}
        >
          Posts
        </button>

        <button
          className={searchType === 'communities' ? 'active' : ''}
          onClick={() => setSearchType('communities')}
        >
          Communities
        </button>

      </div>

      {isLoading && <p>Searching...</p>}

      {searchError && <p>{searchError}</p>}

      {!isLoading && !searchError && communities.length === 0 && (
        <p>No communities found.</p>
      )}
      {!isLoading && !searchError &&
        (searchType === 'all' || searchType === 'posts') && (
          <section>
            <h2>Posts</h2>

            {posts.length === 0 && (
              <p>No posts found.</p>
            )}

            {posts.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </section>
        )}

      {!isLoading && !searchError &&
        (searchType === 'all' || searchType === 'communities') && (
          <section>
            <h2>Communities</h2>

            {communities.length === 0 && (
              <p>No communities found.</p>
            )}

            {communities.map(community => (
              <Link
                key={community.id}
                to={`/r/${community.name}`}
                className="community-search-result"
              >
                <h3>r/{community.name}</h3>

                <p>{community.description}</p>

                <span>
                  {community.memberCount}{' '}
                  {community.memberCount === 1
                    ? 'member'
                    : 'members'}
                </span>
              </Link>
            ))}
          </section>
        )}    </PageLayout>
  );
}