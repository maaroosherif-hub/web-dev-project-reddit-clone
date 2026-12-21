import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';
import { Input } from '../../components/ui/Input/Input.jsx';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';
import { ImagePicker } from '../../components/posts/ImagePicker/ImagePicker.jsx';
import {
  createDraft,
  createImagePost,
  createPost,
  getDraft,
  getMyCommunities,
  publishDraft,
  updateDraft,
} from '../../api/api.js';
import { useAuth } from '../../context/authContext.js';
import { safeHttpUrl } from '../../utils/safeLink.js';
import { MarkdownEditor } from '../../components/posts/MarkdownEditor/MarkdownEditor.jsx';
import './CreatePostPage.css';

// /submit (or /submit?community=webdev to preselect a community).
// /submit?draft=<id> continues a saved draft (slice 6).
// Text, Image (slice 3) and Link (slice 4) tabs.
export function CreatePostPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user, openAuthModal } = useAuth(); // null = nobody is logged in

  // The communities the user can post in (the ones they joined).
  const [communities, setCommunities] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  // The form. The page remembers what is typed (controlled inputs).
  const [postType, setPostType] = useState('text'); // which tab: 'text' | 'image' | 'link'
  const [file, setFile] = useState(null); // the picked image (Image tab)
  const [community, setCommunity] = useState('');
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState(''); // the link (Link tab)
  const [body, setBody] = useState('');

  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Drafts (slice 6). draftId = the draft this form is saving into (null = none yet).
  const [draftId, setDraftId] = useState(searchParams.get('draft'));
  const [isSavingDraft, setIsSavingDraft] = useState(false);
  const [draftSavedAt, setDraftSavedAt] = useState(null); // shows "Draft saved"
  const [draftLoadError, setDraftLoadError] = useState('');

  // Load the joined communities once, and preselect ?community=... if it's one of them.
  // Only when someone is logged in: a guest has no communities to post in.
  useEffect(() => {
    if (!user) return; // the page shows "Log in to post" instead (below)
    async function load() {
      try {
        const mine = await getMyCommunities();
        setCommunities(mine);

        // Continuing a draft: fill the form with what was saved.
        const draftParam = searchParams.get('draft');
        const draft = draftParam ? await getDraft(draftParam).catch(() => null) : null;
        if (draftParam && !draft) {
          setDraftLoadError("That draft wasn't found. It may have been published or deleted.");
          setDraftId(null); // start fresh: Post makes a normal post, Save draft a new draft
        }
        if (draft) {
          setPostType(draft.type);
          setTitle(draft.title);
          setBody(draft.body);
          setUrl(draft.url);
        }

        const wanted = draft?.community?.name ?? searchParams.get('community');
        const preselected = mine.find((c) => c.name === wanted) || mine[0];
        if (preselected) setCommunity(preselected.name);
      } catch (err) {
        setLoadError(err.message);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [searchParams, user]);

  async function handleSubmit(event) {
    event.preventDefault(); // a form would normally reload the page

    // Quick check in the browser for a fast message. The server checks again.
    if (!title.trim()) {
      setError('Title is required');
      return;
    }
    if (postType === 'image' && !file) {
      setError('Choose an image');
      return;
    }
    if (postType === 'link' && !safeHttpUrl(url.trim())) {
      setError('Paste a link that starts with https:// or http://');
      return;
    }

    setError('');
    setIsSubmitting(true); // the button shows a spinner and can't be clicked twice
    try {
      // From a draft: save the latest changes into it, then publish it.
      // The server runs the normal post checks and deletes the draft.
      if (draftId && postType !== 'image') {
        await updateDraft(draftId, draftFields());
        const post = await publishDraft(draftId);
        navigate(`/r/${post.community.name}/comments/${post.id}`);
        return;
      }

      const post =
        postType === 'image'
          ? await createImagePost({ community, title, body, file })
          : postType === 'link'
            ? await createPost({
                type: 'link',
                community,
                title,
                url: url.trim(),
              })
            : await createPost({ community, title, body });
      // Success: go to the new post's page.
      navigate(`/r/${post.community.name}/comments/${post.id}`);
    } catch (err) {
      setError(err.message); // the server's message, e.g. "You are banned from this community"
      setIsSubmitting(false);
    }
  }

  // What a draft stores: everything in the form except an image.
  function draftFields() {
    return { type: postType, community, title, body, url: url.trim() };
  }

  // Save draft: the first click creates it, later clicks update the same draft.
  // No title needed: a draft may be half-finished.
  async function handleSaveDraft() {
    setError('');
    setIsSavingDraft(true);
    try {
      const saved = draftId
        ? await updateDraft(draftId, draftFields())
        : await createDraft(draftFields());
      setDraftId(saved.id);
      setDraftSavedAt(new Date());
    } catch (err) {
      setError(err.message); // e.g. "Write something before saving a draft"
    } finally {
      setIsSavingDraft(false);
    }
  }

  // A guest sees a Log In button instead of a form that would fail with 401.
  // After logging in, the page reloads by itself (Team 2's key in App.jsx).
  if (!user) {
    return (
      <PageLayout>
        <h1>Create a post</h1>
        <p>Log in to post.</p>
        <Button onClick={() => openAuthModal('login')}>Log In</Button>
      </PageLayout>
    );
  }

  if (isLoading) {
    return (
      <PageLayout>
        <Spinner />
      </PageLayout>
    );
  }

  if (loadError) {
    return (
      <PageLayout>
        <h1>Create a post</h1>
        <p className="create-post-error">Couldn't load your communities: {loadError}</p>
      </PageLayout>
    );
  }

  if (communities.length === 0) {
    return (
      <PageLayout>
        <h1>Create a post</h1>
        <p>Join a community first. You can only post in communities you joined.</p>
      </PageLayout>
    );
  }

  return (
    <PageLayout>
      <h1>Create a post</h1>
      {draftId && <p className="create-post-draft-label">Editing a draft</p>}
      {draftLoadError && <p className="create-post-error">{draftLoadError}</p>}

      <form className="create-post-form" onSubmit={handleSubmit}>
        {/* The tabs. Switching keeps what you typed; only the chosen tab's fields are sent. */}
        <div className="create-post-tabs" role="group" aria-label="Post type">
          {[
            ['text', 'Text'],
            ['image', 'Image'],
            ['link', 'Link'],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              className={
                postType === value ? 'create-post-tab create-post-tab-active' : 'create-post-tab'
              }
              aria-pressed={postType === value}
              onClick={() => {
                setPostType(value);
                setError('');
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="create-post-label" htmlFor="create-post-community">
          Community
        </label>
        <select
          id="create-post-community"
          className="create-post-select"
          value={community}
          onChange={(event) => setCommunity(event.target.value)}
        >
          {communities.map((c) => (
            <option key={c.id} value={c.name}>
              r/{c.name}
            </option>
          ))}
        </select>

        <Input
          label="Title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={300}
          placeholder="An interesting title"
        />

        {postType === 'image' && <ImagePicker file={file} onChange={setFile} onError={setError} />}

        {/* A post is ONE type (like Reddit): only this tab's fields are sent.
            If something from another tab is waiting, say it won't be posted. */}
        {postType !== 'image' && file && (
          <p className="create-post-note">
            Your picked image won't be posted: a post is either text, an image or a link. Go back to
            the Image tab to post it.
          </p>
        )}
        {postType !== 'link' && url.trim() && (
          <p className="create-post-note">
            Your link won't be posted: a post is either text, an image or a link. Go back to the
            Link tab to post it.
          </p>
        )}

        {postType === 'link' && (
          <Input
            label="Link"
            type="url"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            maxLength={2000}
            placeholder="https://example.com/article"
          />
        )}

        {/* Link posts have no text under them, like on Reddit. */}
        {postType !== 'link' && (
          <MarkdownEditor
            label={postType === 'image' ? 'Caption (optional)' : 'Body (optional)'}
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={40000}
            placeholder="Text"
            rows={postType === 'image' ? 3 : 6}
          />
        )}

        {error && <p className="create-post-error">{error}</p>}

        <div className="create-post-actions">
          {draftSavedAt && !isSavingDraft && (
            <span className="create-post-draft-saved" role="status">
              Draft saved
            </span>
          )}
          {/* Image posts can't be drafts: keeping the image would mean uploading it. */}
          {postType !== 'image' && (
            <Button
              variant="secondary"
              onClick={handleSaveDraft}
              loading={isSavingDraft}
              disabled={isSubmitting}
            >
              Save draft
            </Button>
          )}
          <Button variant="secondary" onClick={() => navigate(-1)} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" loading={isSubmitting}>
            Post
          </Button>
        </div>
      </form>
    </PageLayout>
  );
}
