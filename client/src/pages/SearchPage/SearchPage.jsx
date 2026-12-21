import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import {
  searchCommunities,
  searchPosts,
  searchUsers,
  searchMedia,
  searchComments
} from '../../api/api.js';
import { PostCard } from '../../components/posts/PostCard/PostCard.jsx';
import './SearchPage.css';

export function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';

  const [communities, setCommunities] = useState([]);
  const [posts, setPosts] = useState([]);
  const [users, setUsers] = useState([]);
  const [media, setMedia] = useState([]);
  const [comments, setComments] = useState([]);

  const [searchType, setSearchType] = useState('all');
  const [isLoading, setIsLoading] = useState(false);
  const [searchError, setSearchError] = useState('');

  useEffect(() => {
    const query = q.trim();

    setCommunities([]);
    setPosts([]);
    setUsers([]);
    setMedia([]);
    setComments([]);
    setSearchError('');

    if (query.length < 2) {
      setIsLoading(false);
      return;
    }

    const controller = new AbortController();

    setIsLoading(true);

    async function loadResults() {
      try {
        const [communityData, postData, userData, mediaData, commentData] =
          await Promise.all([
            searchCommunities(query, controller.signal),
            searchPosts(query, controller.signal),
            searchUsers(query, controller.signal),
            searchMedia(query, controller.signal),
            searchComments(query, controller.signal)
          ]);

        if (!controller.signal.aborted) {
          setCommunities(communityData.communities);
          setPosts(postData.posts);
          setUsers(userData.users);
          setMedia(mediaData.media);
          setComments(commentData.comments);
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

        <button
          className={searchType === 'people' ? 'active' : ''}
          onClick={() => setSearchType('people')}
        >
          People
        </button>

        <button
          className={searchType === 'media' ? 'active' : ''}
          onClick={() => setSearchType('media')}
        >
          Media
        </button>
        <button
          className={searchType === 'comments' ? 'active' : ''}
          onClick={() => setSearchType('comments')}
        >
          Comments
        </button>

      </div>

      {isLoading && <p>Searching...</p>}

      {searchError && <p>{searchError}</p>}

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
        )}

      {!isLoading && !searchError &&
        (searchType === 'all' || searchType === 'people') && (
          <section>
            <h2>People</h2>

            {users.length === 0 && (
              <p>No users found.</p>
            )}

            {users.map(user => (
              <Link
                key={user.id}
                to={`/u/${user.username}`}
                className="community-search-result"
              >
                <h3>u/{user.username}</h3>

                <p>{user.displayName}</p>

                <p>{user.bio}</p>
              </Link>
            ))}
          </section>
        )}

      {!isLoading && !searchError &&
        searchType === 'media' && (
          <section>
            <h2>Media</h2>

            {media.length === 0 && (
              <p>No media found.</p>
            )}

            {media.map(post => (
              <PostCard key={post.id} post={post} />
            ))}
          </section>
        )}
      {!isLoading && !searchError &&
        (searchType === 'all' || searchType === 'comments') && (
          <section>
            <h2>Comments</h2>

            {comments.length === 0 && (
              <p>No comments found.</p>
            )}

            {comments.map(comment => (
              <Link
                key={comment.id}
                to={`/r/${comment.post.community}/comments/${comment.post.id}`}
                className="community-search-result"
              >
                <span>r/{comment.post.community}</span>

                <h3>{comment.post.title}</h3>

                <span>
                  {comment.author.username
                    ? `u/${comment.author.username}`
                    : '[deleted]'}
                </span>

                <p>{comment.body}</p>

                <span>
                  {comment.upvotes - comment.downvotes} points
                </span>
              </Link>
            ))}
          </section>
        )}

    </PageLayout>
  );
}