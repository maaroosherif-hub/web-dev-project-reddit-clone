# Posts feature: design

**Owner:** Omar (Team 1). **Date:** 2026-12-01.
**Scope:** the Posts feature end to end (React + Express + MongoDB), plus the shared React app shell (Team 1's shared piece).

---

## 1. What we are building

- **Must have (PDF):**
  - Create a post in a community: text, image or link.
  - View a post.
  - Edit and delete your own post.
  - Moderators can remove posts in their community.
- **Go deeper (all four chosen):**
  - Link previews
  - Soft delete
  - Markdown in text posts
  - Drafts
- **Shared piece:** create the shared `client/` React app:
  - routing
  - Navbar, left sidebar, page layout
  - `theme.css` + `global.css`
  - basic UI pieces (Button, Input/TextArea, Modal, Dropdown, Avatar, Spinner)

**Not ours (other owners):**

| Thing | Owner |
|---|---|
| Post lists: home feed, community post list, sorting, pagination, profile post list | Team 3 (Voting & Feed) |
| Updating `score` (votes) | Team 3 (Voting) |
| Updating `commentCount`, the comment section under a post | Baher (Comments) |
| Login, `requireAuth`, the User model, profile pages, search | Team 2 |
| Community model, `canModerate()`, `isBanned()` | Taher (Communities) |

---

## 2. How we build it: thin slices, end to end

Each slice goes through every layer:

**model → route → Postman → `api.js` → page**

Each slice gets its own branch and pull request, reviewed by Baher.

| # | Slice | Done when |
|---|---|---|
| 0 | **App shell:** `client/` setup, routing, theme + UI pieces, Navbar / sidebar / layout, dev-user switch | App runs. Every route shows its page or a placeholder. Works at 375px and 1280px. |
| 1 | **Text post:** Post model, `POST /api/posts`, `GET /api/posts/:id`, Postman, Create page (Text tab), Post page, basic `PostCard` | Can create a text post in a community and open its page |
| 2 | **Edit, delete, remove:** `PATCH`, `DELETE`, `POST /:id/remove` with permission checks | Author can edit/delete; moderator can remove; everyone else gets 403 |
| 3 | **Image posts:** Cloudinary + `POST /api/uploads/image` + Image tab | Image posts show the uploaded image |
| 4 | **Link posts + preview:** `url`, safe Open Graph fetch, `POST /api/posts/link-preview` | Link posts show a preview card; unsafe URLs are refused |
| 5 | **Markdown:** Write/Preview tabs, safe rendering | Formatting shows; `<script>` in a post does nothing |
| 6 | **Drafts:** Draft model, `/api/drafts` routes, DraftsList | Save, reopen, publish and delete drafts |
| 7 | **Finish:** loading / empty / error states, responsive check, Baher's `CommentSection` on the Post page | Definition of done in `TEAM_PLAN.md` is met |

---

## 3. Data (MongoDB, `server/src/models/`)

### `Post`

| Field | Type | Rules |
|---|---|---|
| `title` | String | required, trimmed, 1–300 characters, can't be edited |
| `type` | String | `'text'` \| `'image'` \| `'link'`, required, can't be changed |
| `body` | String | text posts only, markdown, max 40,000 characters, optional |
| `imageUrl`, `imagePublicId` | String | image posts only, both required for type `image` |
| `url` | String | link posts only, required for type `link`, must start with `http://` or `https://` |
| `linkPreview` | `{ title, description, imageUrl, siteName }` | filled in by the server; may be empty if the site has no tags |
| `community` | ObjectId → Community | required |
| `author` | ObjectId → User | required |
| `score` | Number | default 0, **only Team 3 changes it** (`$inc`) |
| `commentCount` | Number | default 0, min 0, **only Baher changes it** |
| `isDeleted` | Boolean | author deleted it (soft delete) |
| `isRemoved` | Boolean | a moderator removed it |
| `isEdited` | Boolean | the body was changed after posting |
| `createdAt`, `updatedAt` | Date | `timestamps: true` |

**Indexes:**
- `{ community: 1, createdAt: -1 }`: a community's newest posts
- `{ author: 1, createdAt: -1 }`: a user's posts
- text index on `title` + `body`, for Team 2's search

**Soft delete:**
- **Author deletes:** `isDeleted = true`. The body, image and link are cleared, the title stays, and the author shows as `[deleted]`.
- **Moderator removes:** `isRemoved = true`. The content is hidden and the post shows `[removed by moderator]`.
- **Either way:** the document stays, so comments and links to the post keep working. Feeds can hide deleted and removed posts.

### `Draft` (separate model, not a flag on Post)

Fields:
- `author` (required)
- `community` (optional)
- `type`, `title`, `body`, `url`, `imageUrl`, `imagePublicId` (all optional)
- timestamps

**Why it's separate:**
- A draft can be incomplete.
- It's private. A separate collection means it can never appear in a feed or search by mistake.

---

## 4. API (Express, `server/src/routes/postRoutes.js`, `draftRoutes.js`, `uploadRoutes.js`)

> **This section is a draft.** The contract the team must match is the **Posts folder in the team Postman collection** (TEAM_PLAN rule 3). It gets created in slice 1 and updated every slice after that. If this section and Postman ever disagree, Postman wins, and this file gets fixed.

**Who relies on what** (tell them before changing any of these):

| Teammate | Relies on |
|---|---|
| Team 3 (Voting & Feed) | the post response shape (for `PostCard` in feeds), and the `score` field they update |
| Baher (Comments) | `post.community` (moderator checks) and `commentCount` |
| Team 2 (Search, Profiles) | the text index on `title` + `body`, and the `author` field |

Every route uses Taher's `devAuth` until Team 2's `requireAuth` exists. Then we swap them, which is a one-line change per router.

| Method + URL | Who | Errors |
|---|---|---|
| `POST /api/posts` | logged in, not banned from the community | 400 validation, 401, 403 banned, 404 community |
| `GET /api/posts/:id` | anyone | 400 bad id, 404 |
| `PATCH /api/posts/:id` | author only; text posts only; `body` only | 400, 401, 403, 404 |
| `DELETE /api/posts/:id` | author only | 401, 403, 404 |
| `POST /api/posts/:id/remove` | community moderator (`canModerate`) | 401, 403, 404 |
| `POST /api/posts/link-preview` | logged in | 400 bad/unsafe URL |
| `POST /api/uploads/image` | logged in; jpg/png/gif/webp; max 5 MB | 400 wrong type/size, 401 |
| `GET /api/drafts`, `POST /api/drafts`, `PATCH /api/drafts/:id`, `DELETE /api/drafts/:id` | the draft's owner only | 400, 401, 403, 404 |

**Response shape for one post** (the API returns `id`, never `_id`):

```json
{
  "id": "…", "type": "link", "title": "…", "body": null,
  "imageUrl": null, "url": "https://…",
  "linkPreview": { "title": "…", "description": "…", "imageUrl": "…", "siteName": "…" },
  "community": { "id": "…", "name": "webdev", "iconUrl": "" },
  "author": { "id": "…", "username": "omar" },
  "score": 0, "commentCount": 0,
  "isEdited": false, "isDeleted": false, "isRemoved": false,
  "canEdit": true, "canModerate": false,
  "createdAt": "…", "updatedAt": "…"
}
```

`canEdit` and `canModerate` are worked out **on the server** for the person asking. The UI uses them only to show or hide buttons; the server checks again on every action.

**Errors** use Taher's existing format: `{ "message": "…" }` with the right status code.

### Safety decisions (good for the discussion)

1. **Link preview runs on the server**, because browsers block reading other sites (CORS). Its limits:
   - only http/https
   - a 5-second timeout
   - pages of 1 MB at most
   - **private/local addresses are refused** (localhost, 10.x, 192.168.x, 127.x…), so nobody can make our server fetch internal pages (SSRF)
2. **Image upload is two steps:** upload, then create the post with the URL.
   - The form can preview the image, and Team 2 / Taher can reuse the upload route.
   - Trade-off: abandoned uploads stay on Cloudinary. That's acceptable for this project.
3. **Cloudinary keys live only in `server/.env`.** They are never committed and never sent to the browser.
4. **Markdown is rendered with `react-markdown`**, which ignores raw HTML, so scripts in posts can't run (XSS).
5. **Permissions are checked on the server every time**, even if the UI hides the button.

### New libraries (announce in the group first, rule 6)

- `server`: `multer` (reads uploaded files), `cloudinary` (stores images)
- `client`: `react-router` (routing, already the team's choice), `react-markdown` (safe markdown)

---

## 5. Frontend (`client/`, Vite + React + plain CSS)

**Routes:**

| Path | Page | Owner |
|---|---|---|
| `/` | Home feed (placeholder) | Team 3 |
| `/r/:name` | Community page (placeholder) | Taher |
| `/r/:name/comments/:postId` | **PostPage** | Omar |
| `/submit` | **CreatePostPage** (`?community=name` preselects one) | Omar |
| `/u/:username` | Profile (placeholder) | Team 2 |
| `/search` | Search (placeholder) | Team 2 |
| `*` | Not found | Omar (shell) |

**Posts components (`client/src/components/posts/`):**

| Component | Job |
|---|---|
| `PostCard` | One post in a list: community, author, time, title, preview, score, comment count, menu. Team 3's feeds use it. |
| `PostBody` | Shows the content by type: markdown text, image, or `LinkPreviewCard` |
| `LinkPreviewCard` | The preview box for a link |
| `PostMenu` | "…" menu: Edit / Delete (author), Remove (moderator) |
| `DraftsList` | Your saved drafts, on the create page |

**Pages:**
- `PostPage`: loads the post, shows it in full, handles edit/delete/remove, and leaves room for Baher's `<CommentSection postId=… />`.
- `CreatePostPage`:
  - community picker (from `GET /api/communities/mine`)
  - Text / Image / Link tabs
  - title with a character counter
  - Write/Preview for markdown
  - image preview after upload
  - link preview
  - Save draft / Post buttons

**`client/src/api/api.js`:**
- The only place that calls `fetch`.
- It adds the temporary `x-user-id` header (for `devAuth`) until Team 2's token exists.
- One function per endpoint: `createPost`, `getPost`, `updatePost`, `deletePost`, `removePost`, `uploadImage`, `getLinkPreview`, the draft functions.

**CSS rules:**
- one `.css` file per component
- class names prefixed with the component name (`post-card-title`)
- colours only from `theme.css` variables
- breakpoints at 767px / 1199px

---

## 6. Testing

- **Postman:** a **Posts** folder in the team collection, with one request and its tests per endpoint:
  - **happy path**
  - **not logged in** → 401
  - **not the author** → 403
  - **bad input** → 400
  - **missing post** → 404
  - **unsafe link-preview URL** → 400
- **Browser:** every page at **375px and 1280px**, including loading, empty and error states.
- **Before each PR:** `npm run build` and `npm run lint` in `client/` pass, and the server starts cleanly.

---

## 7. How Omar learns while building (the learning loop)

Every step follows this loop:

1. **Concept first:** what it is, why we need it, a tiny example, and **which lab it connects to** (section 8).
2. **Small chunks:** 10–30 lines at a time, with comments on anything non-obvious.
3. **Omar types it himself.** No copy-paste.
4. **Run it, then break it on purpose** (wrong input, missing field) to see what happens.
5. **2–3 questions**, answered in his own words. If he can't answer, we go over it again.
6. **"Your turn" exercise:** after one piece is shown (e.g. the create route), Omar writes a similar one alone (e.g. the delete route), and it gets reviewed.
7. **Notebook notes:** a short keyword block per step.
8. **Commit only when he can explain every line.**

**Help fades over time:**
- slices 0–1: guided
- slices 2–4: explain, then Omar writes more alone
- slices 5–7: Omar writes first, then review

If Omar is tired, we stop. Nothing gets built ahead of him.

---

## 8. Where each concept appears in the labs

Use this to connect what we build to what the course already taught.

| Concept we use | Where in Posts | Lab |
|---|---|---|
| Git: branches, commits, pull requests | every slice | **Lab 1** |
| DOM events (`click`, `submit`), `preventDefault` | forms on CreatePostPage | **Lab 3** |
| Arrays `map()` / `filter()` | rendering lists (drafts, communities), removing an item from a list | **Lab 4** (Arrays) |
| Destructuring, spread/rest | `const { title, body } = req.body`, props, copying objects `{ ...post, body }` | **Lab 4** |
| Arrow functions, template literals | everywhere, e.g. `` `/api/posts/${id}` `` | **Lab 4** |
| Callbacks, and why async/await replaced "callback hell" | event handlers, Express route handlers | **Lab 4** (Callbacks) |
| Classes (`class … extends`) | how Mongoose models and `Error` work underneath | **Lab 4** (Classes) |
| `import` / `export` modules | every file | **Lab 4** (ES6 modules) |
| Components, JSX, `{}` in markup | every page and component | **Lab 5** |
| Lists with `.map()` + `key` | DraftsList, community picker | **Lab 5** |
| Conditional rendering (`? :`) | text vs image vs link body; `[deleted]` | **Lab 5** |
| `useState` | form fields, selected tab, loading/error | **Lab 5** |
| Props + passing a callback down | `PostCard post={…}`, `PostMenu onDelete={…}` | **Lab 5** (Sharing data between components) |
| Declarative UI: "change the state, React updates the screen" | the whole frontend | **Lab 5** |
| Vite project, `className`, components folder | the shell (slice 0) | **Lab 6** |
| `useEffect` to load data | PostPage loading the post | **Lab 6** |
| react-router: `Routes`, `Route`, `Link`, `useParams` | routing, `/r/:name/comments/:postId` | **Lab 6** |
| REST: methods (GET/POST/PATCH/DELETE) and URLs as resources | every endpoint | **Lab 7** |
| Postman requests and tests | testing each endpoint | **Lab 7** |
| `fetch` + `async/await` + `try/catch`, one `api.js` | `client/src/api/api.js` | **Lab 7** |
| TypeScript | not used: the team chose plain JavaScript | **Lab 4** (good to know why) |

**Not in the labs yet** (explained from scratch when we reach them):
- Express (routers, middleware)
- MongoDB / Mongoose (schemas, indexes)
- file uploads (multer, Cloudinary)
- server-side fetching and SSRF
- markdown + XSS
