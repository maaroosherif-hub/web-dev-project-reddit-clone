# Reddit Clone: Frontend Brief for Baher

> **Who this is for:** Baher (frontend, with Omar).
> **Written by:** Omar, from the team planning sessions.
> **How to use it:** read it fully once yourself, then give this whole file to your Claude as the first message (see section 14 for a ready-made prompt).

---

## 0. TL;DR

- We are building a **Reddit clone** for the CSE343 Web Development project using **MERN** (MongoDB, Express, React, Node).
- **You and Omar own the frontend** (React + Vite + plain CSS). Taher and Joe own the **database**, Etribby and Marwan own the **backend**.
- We work **one feature at a time**. For each feature, the whole team first agrees on an **API contract** (in Postman). Frontend builds the page against a **local mock** that follows that contract, while backend builds the real endpoint. Then we flip a switch and connect them.
- **Your tasks are B1 to B13** (section 8), about 35 "points" of work, balanced against Omar's 34.
- **Start with B1 (theme + basic UI pieces)** because Omar uses them too.
- Every one of us gets **questioned individually on our own code** (30% of the grade). **Understand every line you commit.** Use Claude to learn and speed up, not to paste code you can't explain.

---

## 1. The project in one page

### What the course asks for (Reddit Clone, from the project PDF)

The UI must **match the real Reddit UI as closely as possible**.

Basic requirements:
1. Account creation and login
2. Viewing/editing a user's profile
3. Creating a community
4. Joining/leaving a community
5. Creating a post in a community
6. Viewing a community's posts
7. Viewing the feed page
8. Upvoting/downvoting posts
9. Commenting on posts
10. Searching for communities and users
11. Replying to comments (nested comment threads)
12. Sorting posts (e.g. New and Top) and loading them in pages on the feed and community pages
13. Editing and deleting your own posts and comments
14. Community moderation: the creator of a community is its moderator and can remove posts and comments in it

**Voting rule:** each user has at most one vote per post. Switching or removing a vote must update the score correctly, even when several votes arrive at the same time. (This is mainly a backend/database problem, but your VoteButtons must send the right values. See B3.)

**AI feature:** users can **summarize a post** with generative AI (Omar's task O12).

### Grading (team part, capped at 80% of the project mark)

| Item | Weight | Who it mostly depends on |
|---|---|---|
| Basic requirements | 25% | Everyone |
| AI integration | 10% | Backend + Omar (O12) |
| **UI** | **15%** | **You and Omar** |
| Database design | 5% | Taher, Joe |
| API design + docs (Swagger/Postman) | 10% | Backend (with the contract we all agree on) |
| Clean code | 5% | Everyone |
| Bonus: chat feature | 5% | Later, if time allows |
| Bonus: deployment | 5% | Later |
| Each extra feature | +2 marks | Anyone |

**Individual part: the discussion (30%).** Each person is asked about the code under their name. If you can't explain it, you lose marks. Generative AI is allowed, but you must fully understand what you submit. Copying someone else's code is plagiarism.

**Deliverables:** code on GitHub, a database schema diagram, API documentation, and a list of each member's contributions.

**"Any device":** the PDF says deployment means the project can be *"accessed by any device from anywhere."* So the site must also **work and look right on phones**. Responsive design is required on every page (see section 6).

### The team

| Pair | People | Owns |
|---|---|---|
| Frontend | **Omar, Baher** | React app in `client/` |
| Database | Taher, Joe | Mongoose schemas/models, indexes, schema diagram |
| Backend | Etribby, Marwan | Express API in `server/`, auth, business rules, AI call, image upload |

Repo: `https://github.com/maaroosherif-hub/web-dev-project-reddit-clone`

---

## 2. Decisions already made (don't change these alone)

| Topic | Decision | Why |
|---|---|---|
| Stack | **MERN** | It's what the labs teach |
| React setup | **Vite** (`npm create vite@latest client -- --template react`) | Exactly like Lab 6 |
| Routing | **react-router** (`BrowserRouter`, `Routes`, `Route`, `Link`, imported from `"react-router"`) | Exactly like Lab 6 |
| Styling | **Plain CSS**: one `.css` file per component, a shared `theme.css` with CSS variables, **class names prefixed with the component name** | Taught in the labs, easy to explain in the discussion. No Tailwind, no MUI |
| Data fetching | **`fetch` + `async/await`**, inside `useEffect`, all calls in **`src/api/api.js`** | Exactly like Labs 6 and 7. No axios |
| Mock strategy | **Option C**: the Postman collection is the contract (and later the API docs). The frontend uses a **local mock** inside `api.js` with a `USE_MOCK` switch, returning the **same shapes** as the Postman examples | We can build a working UI before the backend exists, without falling out of sync with it |
| Auth | **JWT in `localStorage`**, sent as `Authorization: Bearer <token>`. Passwords hashed with bcrypt on the server. **Sign up: username + email + password. Log in: username + password** | Works the same on every browser. Cross-domain cookies get blocked on Safari/iPhone |
| Post types | **Text, Image (upload), Link** | Full Reddit experience. Images go to **Cloudinary** via the backend (multer), and only the URL is stored in MongoDB |
| Responsive | **Required on every page** | "Any device" + Reddit itself is responsive |
| Work order | **Feature by feature**, no fixed weeks | See section 9 |

### Still undecided (team decisions, don't decide alone)
- AI provider for the summary (Gemini / OpenAI / ...). Backend's call, but it affects O12.
- Final database schema (Taher and Joe).
- **The full API contract** (all 6 of us, in Postman). The shapes in section 7 are a **draft** until the contract is agreed.
- Shared dev database (probably MongoDB Atlas).
- Whether we do the chat bonus.

---

## 3. How the whole system fits together

```
 ┌───────────────────────────── BROWSER (any device) ─────────────────────────────┐
 │                                                                                │
 │   React app (client/)  ← Omar + Baher                                          │
 │                                                                                │
 │   pages/ (HomePage, PostPage, …)                                               │
 │        │  call functions like getPosts(), votePost(), createComment()          │
 │        ▼                                                                       │
 │   api/api.js  ──── USE_MOCK = true ───►  api/mock/  (fake data in memory)      │
 │        │                                                                       │
 │        └──────── USE_MOCK = false ──► fetch("https://…/api/…")                 │
 │                                       + header Authorization: Bearer <JWT>     │
 └──────────────────────────────────────────────┬─────────────────────────────────┘
                                                │ HTTP + JSON (REST, Lab 7)
                                                ▼
 ┌──────────────────────────── SERVER (server/) ← Etribby + Marwan ───────────────┐
 │  Express routes  →  auth middleware (checks the JWT)  →  controllers (logic)   │
 │        │                                   │                     │             │
 │        │                                   │                     └─► AI API    │
 │        │                                   └─► Cloudinary (image uploads)      │
 │        ▼                                                                       │
 │  Mongoose models  ← Taher + Joe                                                │
 └────────┬───────────────────────────────────────────────────────────────────────┘
          ▼
     MongoDB (Atlas)
```

### The life of one click (example: you upvote a post)
1. The user clicks ▲ in **`VoteButtons`** (your component).
2. `VoteButtons` **immediately** shows the new score (so it feels instant), then calls `votePost(postId, 1)` from `api.js`.
3. **Mock mode:** `api.js` updates the fake data in memory and returns `{ score, myVote }`.
   **Real mode:** `api.js` sends `POST /api/posts/:id/vote` with body `{ "value": 1 }` and the JWT header.
4. The backend checks the token, works out who the user is, and updates the vote and score **atomically**, so votes arriving at the same moment can't corrupt the score.
5. The response `{ score, myVote }` comes back. `VoteButtons` sets the real score from the server. If the request **failed**, it **undoes** the instant change and shows an error.

### Why the mock + contract matters
- The **contract** (Postman collection) is the promise between all 3 pairs: "this endpoint takes this and returns this".
- Your mock **must return exactly the shapes in the contract**. Then, on integration day, we set `USE_MOCK = false` and the pages keep working.
- If you need a field that isn't in the contract (e.g. `commentCount` on a post), **don't just add it to the mock**. Ask the team to add it to the contract so the backend returns it too.

---

## 4. Repo and folder layout

Omar does the initial setup (task O1) and pushes it. Then you clone/pull and work inside `client/`.

```
web-dev-project-reddit-clone/
├── client/                      ← frontend (Omar + Baher)
│   ├── index.html
│   ├── package.json
│   └── src/
│       ├── main.jsx             ← <BrowserRouter><App/></BrowserRouter>
│       ├── App.jsx              ← <Routes> with all pages
│       ├── api/
│       │   ├── api.js           ← ALL network calls live here (USE_MOCK switch)
│       │   └── mock/
│       │       ├── data.js      ← sample users, communities, posts, comments, votes
│       │       └── handlers.js  ← mock versions of each api function (optional split)
│       ├── components/          ← reusable pieces: each = Name.jsx + Name.css
│       │   ├── ui/              ← B1: Button, Input, Avatar, Modal, Dropdown, Spinner
│       │   ├── PostCard/        ← B2
│       │   ├── VoteButtons/     ← B3
│       │   ├── CommentTree/     ← B7
│       │   └── …
│       ├── pages/               ← one folder per route: Name.jsx + Name.css
│       │   ├── HomePage/
│       │   ├── PostPage/        ← B5
│       │   ├── CreatePostPage/  ← B4
│       │   ├── SearchPage/      ← B12
│       │   └── …
│       ├── context/             ← AuthContext (Omar, O4)
│       ├── hooks/               ← shared hooks (e.g. usePagedPosts by Omar, O9)
│       └── styles/
│           ├── theme.css        ← B1: CSS variables (colours, font, sizes)
│           └── global.css       ← B1: resets, body font, base element styles
└── server/                      ← backend (Etribby + Marwan, Taher + Joe)
```

### Routes (draft, Omar wires them in `App.jsx`)

| URL | Page | Owner |
|---|---|---|
| `/` | Home feed | Omar (O9) |
| `/r/:communityName` | Community page | Omar (O7) |
| `/r/:communityName/comments/:postId` | **Post detail page** | **Baher (B5)** |
| `/submit` (optionally `?community=name`) | **Create post page** | **Baher (B4)** |
| `/u/:username` | Profile page | Omar (O11) |
| `/settings/profile` (or a modal) | **Edit profile** | **Baher (B11)** |
| `/search?q=...&type=communities\|users` | **Search results** | **Baher (B12)** |
| `*` | **404 page** | **Baher (B13)** |

Login/Signup are **modals** like on Reddit (Omar, O5), not separate pages.

---

## 5. Coding conventions (so our code looks like one person wrote it)

### Components
- **Function components + hooks only** (`useState`, `useEffect`, `useContext`, custom hooks), as in Lab 6.
- One component per file. File name = component name in PascalCase: `PostCard.jsx` + `PostCard.css`.
- Use **named exports**, as in Lab 6 (`import { Header } from '../components/Header'`): `export function PostCard(...)`.
- Keep components small. If a file goes past ~150 lines, split it.
- **Pages fetch data, components display it.** A page calls `api.js` in a `useEffect` and passes data down as props. Reusable components (PostCard, CommentTree) don't fetch on their own, except for actions like voting or replying, which call `api.js` functions.

### CSS rules
1. **Every class starts with its component name** in kebab-case:
   ```css
   /* PostCard.css */
   .post-card { ... }
   .post-card__title { ... }
   .post-card__meta { ... }
   .post-card--removed { ... }   /* variant */
   ```
   This stops your `.title` from clashing with Omar's `.title`.
2. **Never hard-code colours, fonts or radii.** Always use the variables from `theme.css`: `color: var(--color-text-secondary);`
3. **Mobile first or desktop first, but always both.** Every component must look right at **375px** (phone) and **1280px+** (desktop). Use media queries (see section 6).
4. Use `className` (not `class`), as in Lab 6.
5. No inline `style={{...}}` except for truly dynamic values (e.g. the indentation depth in CommentTree).

### JavaScript
- `const` by default, `let` only when you reassign, never `var` (Lab 3).
- `===` not `==` (Lab 3).
- `async/await` with `try/catch` for every API call. Show the user an error, never fail silently.
- Prefer `textContent`-style rendering: React escapes text by default. **Never use `dangerouslySetInnerHTML`** (it would let users inject scripts into posts).
- Descriptive names: `handleUpvoteClick`, not `f1`.

### Git workflow
- **Never push directly to `main`.**
- One branch per task: `feature/B2-postcard`, `feature/B7-comment-tree`.
- Small commits with clear messages: `Add PostCard image variant`.
- Open a **Pull Request** when the task is done. **Omar reviews your PRs and you review his.** Read each other's code: it helps in the discussion, and the PR history proves your contributions.
- Pull `main` often (`git pull origin main`) to avoid big conflicts.

---

## 6. Theme, look and responsive layout

### Get Reddit's real values
Open reddit.com, press **F12 → Elements → Computed**, and read the real colours, font, font sizes, border-radius and spacing. Put them in `theme.css`. Take screenshots (desktop **and** phone) of: home feed, community page, post with comments, profile, create post, login popup. These are our reference for the 15% UI grade.

### `theme.css` starter (values are approximate, **check them in DevTools**)
```css
:root {
  /* brand */
  --color-brand: #FF4500;          /* Reddit orange */
  --color-upvote: #D93A00;         /* verify */
  --color-downvote: #6A5CFF;       /* verify */

  /* surfaces & text */
  --color-bg: #FFFFFF;
  --color-bg-secondary: #F6F7F8;   /* verify */
  --color-border: #EDEFF1;         /* verify */
  --color-text: #1C1C1C;
  --color-text-secondary: #576F76; /* verify */

  /* type */
  --font-family: "Reddit Sans", -apple-system, "Segoe UI", Roboto, sans-serif;
  --font-size-xs: 12px;
  --font-size-sm: 14px;
  --font-size-md: 16px;
  --font-size-lg: 20px;

  /* shape & spacing */
  --radius-sm: 8px;
  --radius-pill: 999px;
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;

  /* layout */
  --navbar-height: 56px;
  --left-sidebar-width: 270px;
  --right-sidebar-width: 316px;
  --content-max-width: 756px;
}
```

### Breakpoints (use the same ones everywhere)
```css
/* phone:   < 768px  → one column, left sidebar becomes a ☰ drawer, right sidebar hidden */
/* tablet:  768–1199px → feed + left sidebar, right sidebar hidden */
/* desktop: ≥ 1200px → left sidebar + feed + right sidebar */
@media (max-width: 767px) { ... }
@media (min-width: 768px) and (max-width: 1199px) { ... }
@media (min-width: 1200px) { ... }
```
Omar owns the **page frame** (Navbar, LeftSidebar, the 3-column layout). You make sure **your components fit** inside it at every width: PostCard full width on phones, images never overflowing, buttons at least 40px tall so they're easy to tap.

---

## 7. Shared data shapes (DRAFT, final version comes from the Postman contract)

Use these for your **mock data and props now**. When the contract is final, update the mock to match it exactly.

```js
// User (public view)
{
  id: "u1",
  username: "omar",
  displayName: "Omar",
  avatarUrl: "https://…" | null,
  bio: "…",
  createdAt: "2026-11-01T10:00:00Z"
}

// Community
{
  id: "c1",
  name: "webdev",                 // shown as r/webdev
  description: "…",
  iconUrl: null, bannerUrl: null,
  creatorId: "u1",                // creator = moderator
  memberCount: 120,
  isMember: true,                 // for the logged-in user
  isModerator: false,             // for the logged-in user
  createdAt: "…"
}

// Post
{
  id: "p1",
  type: "text" | "image" | "link",
  title: "Hello Reddit",
  body: "markdown/plain text" | null,       // text posts
  imageUrl: "https://res.cloudinary…" | null, // image posts
  linkUrl: "https://…" | null,              // link posts
  community: { id: "c1", name: "webdev", iconUrl: null },
  author: { id: "u1", username: "omar", avatarUrl: null },
  score: 42,
  myVote: 1 | -1 | 0,                       // the logged-in user's vote
  commentCount: 7,
  isEdited: false,
  isRemoved: false,                         // removed by a moderator
  createdAt: "…", updatedAt: "…"
}

// Comment (the API returns a FLAT list; CommentTree builds the tree, see B7)
{
  id: "cm1",
  postId: "p1",
  parentId: null | "cm0",                   // null = top-level comment
  body: "…",
  author: { id: "u2", username: "baher", avatarUrl: null },
  isDeleted: false,                         // author deleted it → show "[deleted]", keep replies
  isRemoved: false,                         // moderator removed it → show "[removed]", keep replies
  isEdited: false,
  createdAt: "…"
}

// Paged list response (feeds, community posts, profile posts, search)
{
  items: [ /* Post objects */ ],
  page: 1,
  hasMore: true
}
```

### `api.js` functions you will use or write (draft names)
| Function | Draft endpoint | Used by |
|---|---|---|
| `getPost(postId)` | `GET /api/posts/:id` | B5 |
| `createPost(data)` | `POST /api/posts` | B4 |
| `uploadImage(file)` → `{ url }` | `POST /api/uploads` (multipart `FormData`) | B4 |
| `updatePost(postId, data)` | `PUT /api/posts/:id` | B6 |
| `deletePost(postId)` | `DELETE /api/posts/:id` | B6 |
| `votePost(postId, value)` → `{ score, myVote }` | `POST /api/posts/:id/vote` body `{ value: 1 \| -1 \| 0 }` | B3 |
| `getComments(postId)` | `GET /api/posts/:id/comments` | B5, B7 |
| `createComment(postId, body, parentId)` | `POST /api/posts/:id/comments` | B8 |
| `updateComment(commentId, body)` | `PUT /api/comments/:id` | B9 |
| `deleteComment(commentId)` | `DELETE /api/comments/:id` | B9 |
| `removePostAsMod(postId)` / `removeCommentAsMod(commentId)` | e.g. `POST /api/posts/:id/remove` | B10 |
| `updateMyProfile(data)` | `PUT /api/users/me` | B11 |
| `searchCommunities(q, page)` / `searchUsers(q, page)` | `GET /api/search?q=&type=&page=` | B12 |
| `getCommunities()` (for the picker) | `GET /api/users/me/communities` | B4 |

### What Omar gives you (agree on these with him early)
- **`useAuth()`** (O4) returns something like `{ user, isLoggedIn, login, logout, openLoginModal }`.
  - Use `user.id === post.author.id` to show **Edit/Delete** (B6, B9).
  - Use `community.isModerator` (or the post's community data) to show **Remove** (B10).
  - If someone **not logged in** clicks vote/comment/reply → call `openLoginModal()` instead.
- **`api.js` base** (O1): a helper like `request(path, options)` that adds the JWT header and turns errors into thrown `Error`s. Write your functions with it.
- **Routes + page frame** (O1, O2, O3): your pages render inside his layout.

### What you give Omar
- **UI pieces (B1)** first: `Button`, `Input`, `Avatar`, `Modal`, `Dropdown`, `Spinner`. He uses them in the Navbar, the modals, etc.
- **`PostCard` (B2)**: his feed, community and profile pages all render a list of your `PostCard`s. Props: `post` (shape above), plus optional `onDeleted(postId)` so the list can remove it.

### Example `api.js` pattern (mock + real)
```js
// src/api/api.js
import { mockVotePost } from './mock/handlers.js';

const USE_MOCK = true;                                   // flipped to false on integration day
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

async function request(path, options = {}) {             // Omar writes this in O1
  const token = localStorage.getItem('token');
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new Error(data?.message || `Request failed (${res.status})`);
  return data;
}

export async function votePost(postId, value) {          // you write this in B3
  if (USE_MOCK) return mockVotePost(postId, value);
  return request(`/api/posts/${postId}/vote`, {
    method: 'POST',
    body: JSON.stringify({ value }),
  });
}
```

---

## 8. Your tasks in detail (B1 to B13, 35 points)

Points = difficulty and size (1 = easy/small, 5 = hard/big). For each task: **what**, **done when**, **tips**, **depends on**.

---

### B1: `theme.css` + basic UI pieces (3 pts) ⭐ DO FIRST
**What:** `styles/theme.css` (variables, section 6), `styles/global.css` (reset, body font, links, scrollbars), and reusable components in `components/ui/`:
- `Button`: variants `primary` (orange), `secondary` (grey), `ghost` (transparent), `danger`. Sizes `sm`/`md`. Props `disabled`, `loading` (shows a spinner), `fullWidth`. Pill-shaped like Reddit's.
- `Input` / `TextArea`: label, placeholder, error message under the field, character counter (optional).
- `Avatar`: shows an image or a coloured circle with the first letter. Sizes.
- `Modal`: overlay, closes on ✕, on Escape and on a click outside. Becomes a full screen sheet on phones.
- `Dropdown`: a "…" button that opens a small menu of options. Closes on outside click.
- `Spinner`.

**Done when:** each piece works in desktop and phone view, uses only theme variables, and Omar has merged it to use in his work.
**Tips:** build a temporary `/dev/ui` page that shows every component in every variant. It makes testing and screenshots easy (remove it or keep it hidden later).
**Depends on:** O1 (project setup).

---

### B2: `PostCard` (3 pts)
**What:** the post preview shown in every feed. Reddit layout: community icon + `r/name` • `u/author` • "5h ago" line, then title, then content by `type`:
- `text`: first few lines of the body, cut off with a fade
- `image`: the image (keep its aspect ratio, max height, `loading="lazy"`)
- `link`: domain + a link-out button

Bottom bar: **VoteButtons (B3)**, 💬 comment count (links to the post page), Share (copies the URL; optional), "…" menu slot (B6/B10).
Clicking the card opens the post page (`/r/:community/comments/:postId`), but clicks on buttons inside it must **not** open it (`event.stopPropagation()`, Lab 3 event bubbling).
Shows `[removed by moderator]` styling if `post.isRemoved`.

**Done when:** all 3 types render correctly from mock data at phone and desktop width, and Omar's feed can render a list of them.
**Tips:** write a small `timeAgo(dateString)` helper in `src/utils/` ("5h ago", "3d ago"). Omar will reuse it.
**Depends on:** B1.

---

### B3: `VoteButtons` (3 pts)
**What:** ▲ score ▼ pill. States: no vote (grey), upvoted (orange ▲ and score), downvoted (purple/blue ▼ and score).
Click logic (Reddit's):
| Current `myVote` | Click ▲ → send | Click ▼ → send |
|---|---|---|
| 0 | 1 | -1 |
| 1 | 0 (remove) | -1 |
| -1 | 1 | 0 (remove) |

**Optimistic update:** change the score immediately: `newScore = score - oldVote + newVote`. Then call `votePost`. On success, set the score and `myVote` from the server response. On failure, **revert** and show an error toast (B13).
Prevent double-sending: disable the buttons while a request is in flight.
Not logged in → `openLoginModal()` instead.

**Done when:** all 6 transitions in the table work against the mock, the revert works (make the mock throw an error to test it), and it looks right in PostCard and on the post page.
**Tips:** be ready to explain in the discussion **why** the frontend never sends "score + 1". It sends the *desired vote* (1/-1/0), and the server computes the score safely. That's what makes the voting rule hold when several votes arrive at once.
**Depends on:** B1, Omar's `useAuth` (O4). Use a fake `useAuth` until his is ready.

---

### B4: Create Post page (5 pts) ⭐ hardest task
**What:** `/submit`, like Reddit's "Create post":
- **Community picker** (dropdown of the communities the user joined, from `getCommunities()`). Preselect from `?community=name` if present.
- **Title** (required, max 300 chars, live counter).
- **Tabs: Text | Images | Link**
  - *Text:* body textarea (optional).
  - *Images:* drag-and-drop zone + "Upload" button. Show a **preview** before posting. Check type (jpg/png/gif/webp) and size (e.g. ≤ 5 MB). Upload with `uploadImage(file)` → `{ url }` (send `FormData`, **without** setting `Content-Type`, so the browser sets the multipart boundary). Show progress/loading.
  - *Link:* URL input with validation (`new URL(value)` inside try/catch).
- **Post** button: disabled until valid. On success, go to the new post's page with `useNavigate()` from `react-router`.
- Keep a draft while switching tabs. Ask "Discard post?" if the user leaves with unsaved text (optional).

**Done when:** all 3 post types can be created against the mock and then appear in the feed. Validation errors are shown. Works on phones.
**Tips:** in mock mode, `uploadImage` can return `URL.createObjectURL(file)` so the preview and the post both work without a backend.
**Depends on:** B1, O1 routes, the contract for posts and uploads.

---

### B5: Post detail page (2 pts)
**What:** `/r/:communityName/comments/:postId`. Reads `postId` with `useParams()`, loads `getPost` + `getComments` in `useEffect` (Lab 6 pattern), and shows:
- the full post (full body / full image / link), with VoteButtons, the "…" menu, and Omar's **Summarize** button slot (O12)
- the comment box (B8)
- `CommentTree` (B7)
- the community's about box on the right on desktop (reuse Omar's community sidebar if it's ready)

Handles loading (skeleton), "post not found" (404 style) and removed posts.
**Depends on:** B2/B3, B7, B8.

---

### B6: Edit and delete your own post (2 pts)
**What:** in the "…" Dropdown on PostCard and the post page, **only if `user.id === post.author.id`**:
- **Edit:** text posts only (Reddit only lets you edit the body). Edit the body in place → `updatePost` → show "(edited)".
- **Delete:** confirm in a Modal → `deletePost`. On the post page, go back home. In a feed, call `onDeleted(postId)` so the list drops it.

**Depends on:** B1 (Dropdown, Modal), B2, `useAuth`.

---

### B7: `CommentTree` (4 pts) ⭐ second-hardest
**What:** turn the **flat** comments list into a **tree** and render it.
1. Build the tree once (with `useMemo`): make a map of `id → comment` with a `children: []` array, then for each comment push it into its parent's `children` (or into the `roots` list if `parentId === null`). O(n), no nested loops.
2. A `Comment` component renders one comment (avatar, `u/name`, time, "(edited)", body, action bar: Reply / Edit / Delete / Remove / "…") and then **renders itself for each child**. This is recursion.
3. Reddit-style **thread lines** on the left, one per depth level. Clicking the line or a `[–]` toggle **collapses** that comment and all its replies (shows "[+] u/name • 3 replies").
4. Deleted/removed comments show `[deleted]` / `[removed]` as author and body, but **their replies are still shown**.
5. Deep threads: limit the indentation on phones (e.g. stop indenting after depth 4, or show "Continue this thread →").
6. Sort comments (optional extra): Best/New.

**Done when:** a mock post with ~15 comments 4+ levels deep renders correctly, collapsing works, and it looks right on a phone.
**Tips:** be ready to explain the tree-building step and the recursion in the discussion. They're classic questions.
**Depends on:** B1.

---

### B8: Comment box + Reply (3 pts)
**What:**
- Top comment box on the post page: textarea that grows as you type, Comment/Cancel buttons, disabled when empty.
- Clicking **Reply** under any comment opens the same box **inline under that comment** → `createComment(postId, body, parentId)`.
- After success, add the new comment into the tree **without reloading the page** (add it to the flat list state, and the tree rebuilds), and update `commentCount`.
- Not logged in → "Log in to comment" + `openLoginModal()`.

**Depends on:** B7, `useAuth`.

---

### B9: Edit and delete your own comments (2 pts)
**What:** on your own comments: **Edit** (inline box with the current text, Save/Cancel → `updateComment`, shows "(edited)") and **Delete** (confirm → `deleteComment` → it becomes `[deleted]` but **stays in the tree** if it has replies).
**Depends on:** B7, B8 (reuse the comment box), B1.

---

### B10: Moderator controls (2 pts)
**What:** if the logged-in user is the **community's moderator** (`isModerator`), show a **Remove** option (shield icon) in the "…" menu on **every** post and comment in that community, even other people's → confirm → `removePostAsMod` / `removeCommentAsMod` → post shows `[removed by moderator]`, comment shows `[removed]`.
**Important:** hiding the button is only for the UI. The **backend must also check** that the user is the moderator. Mention that in the discussion.
**Depends on:** B6, B9, community data from Omar's side.

---

### B11: Edit profile (2 pts)
**What:** page or modal (agree with Omar, who owns the profile page O11) to change **display name**, **bio** (max length + counter) and **avatar** (upload via `uploadImage`, with a preview) → `updateMyProfile` → update the user in `useAuth` so the Navbar avatar changes right away.
**Depends on:** B1, O4, O11, `uploadImage` from B4.

---

### B12: Search results page (2 pts)
**What:** `/search?q=react&type=communities` (read with `useSearchParams()`). Tabs **Communities | Users**:
- Community result: icon, `r/name`, member count, description, Join button (reuse Omar's join logic if possible).
- User result: avatar, `u/name`, display name.
- Paging ("Load more"), empty state ("No results for 'xyz'"), loading skeletons.
Omar's search bar (O10) sends the user here when they press Enter.
**Depends on:** B1, the search contract.

---

### B13: App-wide states (2 pts)
**What:**
- **Skeleton loaders**: grey animated placeholders for PostCard, the post page and comments.
- **Empty states**: "No posts yet", "Be the first to comment".
- **Toasts**: small pop-up messages in a corner (success/error), usable from anywhere, e.g. `const { showToast } = useToast()` with a tiny context. Used by B3 when a vote fails, etc.
- **404 page** for unknown routes (the `*` route), Reddit-style.
**Depends on:** B1.

---

## 9. Order of work (you and Omar in parallel)

| Phase | Omar | Baher (you) |
|---|---|---|
| **1. Foundation** | O1 setup → O2 Navbar → O3 Left sidebar | **B1** theme + UI pieces → **B2** PostCard → **B3** VoteButtons (hard-coded data) |
| **2. Auth** | O4 auth state → O5 Login/Signup modals | **B5** Post page → **B7** CommentTree (hard-coded data) |
| **3. Communities + posts** | O6 create community → O7 community page → O8 join/leave → O9 feed + sorting + pages | **B4** Create Post → **B6** edit/delete post |
| **4. Comments + search** | O10 search bar → O11 profile page | **B8** comment box/reply → **B9** edit/delete comments → **B10** mod controls |
| **5. Finish** | O12 AI summarize | **B11** edit profile → **B12** search page → **B13** app-wide states |
| **Both, always** | Check every page at phone width and against the Reddit screenshots | same |

**Phase 1 doesn't need the contract.** Build components with hard-coded sample props. From phase 2 on, switch to `api.js` + mock data as soon as the team agrees that feature's part of the contract.

### Omar's tasks (so you know what's not yours)
O1 project setup + `api.js` base · O2 Navbar · O3 Left sidebar + mobile drawer · O4 auth state (`useAuth`) + protected routes · O5 Login/Signup modals · O6 Create community modal · O7 Community page · O8 Join/leave sync · O9 Feed + New/Top sorting + pages (reusable hook) · O10 Search bar with live dropdown · O11 Profile page · O12 AI Summarize.

**Chat bonus** (not assigned yet): if we do it, Omar builds the conversations list and you build the message window.

---

## 10. Integration day for each feature (mock → real)

When the backend says a feature's endpoints are ready:
1. Run the backend locally (or use the shared dev server) and test the endpoints in **Postman** first.
2. Set `USE_MOCK = false` (or per feature, if we split the flag).
3. Click through the feature. Anything that breaks is a **contract mismatch**: compare the real response with the Postman example and find out which side drifted. **Fix the side that's wrong, then update the Postman collection** so it stays the source of truth.
4. Watch for:
   - **CORS errors** in the browser console → the backend must allow the frontend's origin.
   - **401 Unauthorized** → the token is missing or expired → `useAuth` should log the user out and open the login modal.
   - IDs: MongoDB returns `_id`. Agree in the contract whether the API returns `id` or `_id` (draft: backend maps it to `id`).
   - Dates come back as ISO strings. Your `timeAgo()` helper must handle them.

---

## 11. Definition of done (check before every PR)

- [ ] Matches Reddit's look (compare with your screenshots side by side)
- [ ] Works at **375px** (phone), **768px** (tablet) and **1280px+** (desktop)
- [ ] Only uses `theme.css` variables, and all class names are prefixed
- [ ] Loading, empty and error states handled
- [ ] Logged-out behaviour handled (opens login instead of failing)
- [ ] No `console.log` leftovers, no unused imports, no warnings in the browser console
- [ ] All network calls go through `api.js` (no `fetch` inside components)
- [ ] Mock data uses the **same shapes as the contract**
- [ ] **You can explain every line** (practise explaining it out loud)
- [ ] Branch + PR + Omar reviewed it

---

## 12. Lab references (what the doctor taught, so we stay consistent)

| Lab | Topic | Used for |
|---|---|---|
| Lab 1 | How the web works, Git & GitHub (clone, add, commit, push) | Our git workflow |
| Section 2 | HTML & CSS | All our CSS |
| Lab 3 | JS basics, DOM, events, **bubbling** & `stopPropagation`, `addEventListener` | Card-click vs button-click in PostCard, dropdown outside-click |
| Lab 4 | Advanced JS | Array methods (`map`, `filter`, `reduce`) for the tree, sorting |
| Lab 5 | React intro (components, props, JSX) | Everything |
| Lab 6 | **Vite**, `className`, **useState / useEffect**, **react-router** (`BrowserRouter`, `Routes`, `Route`, `Link`), shared `components/` folder | Our whole setup |
| Lab 7 | **Backend basics, REST** (GET/POST/PUT/DELETE, path/query params, JSON body), **Postman mock servers**, `fetch` + **async/await**, `api.js` | Our contract + `api.js` approach |

---

## 13. Working with Claude: rules for Baher's Claude

These rules exist because **Baher will be questioned on every line** of this code.

1. **Teach while building.** Before writing a component, explain the plan in a few sentences. After writing it, explain anything non-obvious (recursion in CommentTree, optimistic updates in VoteButtons, `FormData` uploads).
2. **Stick to the course stack:** React (Vite), function components + hooks, react-router (import from `"react-router"`), plain CSS files with prefixed class names and `theme.css` variables, `fetch` + `async/await`, all calls in `api.js`. **No** Tailwind, MUI, styled-components, axios, Redux, or TypeScript unless the team agrees.
3. **Only touch Baher's files and tasks** (B1–B13). If something in Omar's area needs a change (Navbar, `useAuth`, routes, the `api.js` base), **say so** instead of editing it, so Baher can coordinate with Omar.
4. **Follow the data shapes** in section 7 (and the final Postman contract once it exists). Don't invent fields. If a field is missing, flag it so it can go into the contract.
5. **Responsive is required.** Check every component at 375px and 1280px.
6. **Keep it simple and readable** over clever. Short functions, clear names, no premature abstractions.
7. **One task per branch**, small commits, and a PR at the end of each task.
8. When in doubt about a team decision (section 2), **ask Baher**. Don't decide it alone.

---

## 14. Ready-made first prompt for your Claude

Copy this into Claude together with this file:

> I'm Baher, one of two frontend developers on a 6-person university team building a Reddit clone (MERN). The attached file `BAHER_FRONTEND_BRIEF.md` is our full plan: read all of it before doing anything, and follow section 13 ("Working with Claude") strictly. I will be questioned in detail on every line of my code, so explain your reasoning as we go and make sure I understand it.
>
> My tasks are B1–B13. Let's start with **B1 (theme.css + global.css + UI pieces in components/ui/)**. Omar has already set up the Vite project in `client/` (task O1). First look at the existing `client/` structure, then propose the plan for B1, then build it step by step.

---

## 15. Quick glossary

| Term | Meaning |
|---|---|
| **Contract** | The agreed list of endpoints + request/response shapes, kept in a **Postman collection** |
| **Mock** | Fake data + fake functions inside `api.js` that behave like the backend, so the frontend works before the backend exists |
| **`USE_MOCK`** | The switch in `api.js`: `true` = use the mock, `false` = call the real server |
| **JWT** | A signed token the server gives after login. We store it in `localStorage` and send it as `Authorization: Bearer <token>` |
| **Optimistic update** | Update the UI immediately, then confirm with the server, and undo if the server says no |
| **Atomic update** | A database update that happens in one step, so two simultaneous requests can't overwrite each other (backend's job for votes) |
| **Responsive** | The layout adapts to the screen width (phone/tablet/desktop) using CSS media queries |
| **PR (Pull Request)** | A request to merge your branch into `main`, reviewed by your teammate first |
| **Cloudinary** | Free image hosting. The backend uploads images there and stores only the URL |
