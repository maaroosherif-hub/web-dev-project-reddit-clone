# Slice 0: App Shell Implementation Plan

> **How this plan is used:** Omar types every file himself (no copy-paste), following the learning loop in the spec (section 7). Claude explains each concept before the code and reviews after. Each task ends with questions and a "your turn" exercise. **Commit only when you can explain every line.**

**Goal:** a shared React app in `client/` with routing, a theme, reusable UI pieces, a Navbar, a left sidebar (a drawer on phones) and placeholder pages, ready for every team's features.

**Architecture:**
- Vite + React single-page app.
- react-router maps URLs to pages.
- Every page sits inside a frame:
  - the Navbar on top
  - the LeftSidebar on the left
  - the page in the middle, wrapped in `PageLayout`, with an optional right column
- All network calls go through `src/api/api.js`, which talks to Taher's Express server.

**Tech stack:**
- React (Vite)
- react-router
- plain CSS with variables
- `fetch` + `async/await`

**Spec:** `docs/superpowers/specs/2026-12-01-posts-design.md` (slice 0, sections 1, 2 and 5)

## Global constraints

- **Plain CSS:** one `.css` file per component, class names prefixed with the component name (`navbar-search`). No Tailwind, no UI libraries.
- **Colours, sizes and fonts** come only from `theme.css` variables.
- **Breakpoints:** phone ≤ 767px, tablet 768–1199px, desktop ≥ 1200px. Everything must work at **375px** and **1280px**.
- **Network calls:** only `src/api/api.js` calls `fetch`.
- **Exports:** components are **named exports** (`export function Navbar`). Only `App.jsx` uses `export default`.
- **Git:** work on branch `feature/shell`, and get a PR reviewed by Baher before merging. Never push to `main`.
- **New libraries:** only `react-router` in this slice.

## Files this slice creates

```
client/
├── index.html                      (from Vite, title changed)
├── package.json                    (from Vite, + react-router)
└── src/
    ├── main.jsx                    starts React + BrowserRouter
    ├── App.jsx                     the frame: Navbar + LeftSidebar + Routes
    ├── App.css
    ├── styles/theme.css            colour/size variables
    ├── styles/global.css           resets, body font
    ├── api/api.js                  request() + getMyCommunities()
    ├── components/
    │   ├── ui/Button/              Button.jsx, Button.css
    │   ├── ui/Spinner/             Spinner.jsx, Spinner.css
    │   ├── ui/Input/               Input.jsx, TextArea.jsx, Input.css
    │   ├── ui/Avatar/              Avatar.jsx, Avatar.css
    │   ├── ui/Modal/               Modal.jsx, Modal.css
    │   ├── ui/Dropdown/            Dropdown.jsx, Dropdown.css
    │   ├── Navbar/                 Navbar.jsx, Navbar.css
    │   ├── LeftSidebar/            LeftSidebar.jsx, LeftSidebar.css
    │   ├── PageLayout/             PageLayout.jsx, PageLayout.css
    │   └── DevUserBar/             DevUserBar.jsx, DevUserBar.css
    └── pages/
        ├── HomePage/ CommunityPage/ PostPage/ CreatePostPage/
        ├── ProfilePage/ SearchPage/ NotFoundPage/
        └── UiPreviewPage/          shows every UI piece (dev only)
```

**About testing:** there's no test framework in `client/`, and the spec doesn't ask for one. Each task is checked with:
- `npm run build` (must succeed)
- `npm run lint` (no errors)
- a browser check at 375px and 1280px, listed in the task

---

### Task 1: Create the Vite app

**Concept (Lab 6, Lab 4 modules):**
- **Vite** is a tool that does two jobs:
  - It runs a dev server that reloads the page when you save a file.
  - It **builds** your JSX into plain JavaScript the browser understands. Lab 5 explains why that's needed: the browser doesn't understand JSX.
- **npm** downloads libraries into `node_modules/` and lists them in `package.json`.
- **react-router** is a library, so it's installed with npm.

**Files:**
- Create: `client/` (made by Vite)
- Modify: `client/index.html`, `client/src/main.jsx`
- Delete: the template's demo files

- [ ] **Step 1: Create the branch and the app.** From the repo root:

```powershell
git switch main
git pull
git switch -c feature/shell
npm create vite@latest client -- --template react
cd client
npm install
npm install react-router
```

- [ ] **Step 2: Remove the template's demo files.**
  - Delete everything inside `client/src/` except `main.jsx`.
  - Delete everything inside `client/public/`.

- [ ] **Step 3: Set the page title.** In `client/index.html`, change the `<title>` line to:

```html
<title>Reddit Clone</title>
```

Also delete any `<link rel="icon" ...>` line that points to a file you deleted.

- [ ] **Step 4: Type `client/src/main.jsx`:**

```jsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router';
import './styles/theme.css';
import './styles/global.css';
import App from './App.jsx';

// Find <div id="root"> in index.html and let React draw the app inside it.
// BrowserRouter wraps everything so every component can use routing.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
```

- [ ] **Step 5: Type a temporary `client/src/App.jsx`, plus two empty files** `client/src/styles/theme.css` and `client/src/styles/global.css` (Task 2 fills them):

```jsx
export default function App() {
  return <h1>Reddit Clone is running</h1>;
}
```

- [ ] **Step 6: Run it.** Run `npm run dev` and open http://localhost:5173.

  Expected: the page shows "Reddit Clone is running".

- [ ] **Step 7: Break it on purpose.** In `main.jsx`, remove the `.jsx` from `'./App.jsx'` and save.
  - Read the error in the terminal and in the browser.
  - Put it back.

**Questions:**
1. What is in `node_modules/`, and why don't we commit it?
2. Why does `main.jsx` import `BrowserRouter` but `App.jsx` doesn't need it yet?
3. What does `npm run dev` start, and what does `npm run build` produce?

**Your turn:** open `package.json`. Find `react-router` under `dependencies`, and find the `dev` and `build` scripts. Explain to me what each one is.

**Notebook:** `npm create vite` → app skeleton · `npm install X` → `package.json` + `node_modules` · Vite = dev server + build (turns JSX into JS) · `createRoot(...).render(<App/>)`

- [ ] **Step 8: Commit** (from the repo root):

```powershell
cd ..
git status
git add client
git commit -m "Shell: create Vite React app with react-router"
```

---

### Task 2: Theme and global styles

**Concept:**
- **CSS variables** (`--color-brand: #ff4500;`) are named values you define once in `:root` and use everywhere with `var(--color-brand)`. Change one line, and every component updates.
- **`@media` queries** apply CSS only at certain screen widths. That's how one page fits both phone and desktop.

**Files:**
- Modify: `client/src/styles/theme.css`, `client/src/styles/global.css`

- [ ] **Step 1: Type `client/src/styles/theme.css`:**

```css
/* All colours, sizes and fonts live here. Components only use var(--name). */
:root {
  /* brand */
  --color-brand: #ff4500;
  --color-brand-hover: #d93900;
  --color-upvote: #d93a00;
  --color-downvote: #6a5cff;
  --color-danger: #c4122f;

  /* surfaces and text */
  --color-bg: #ffffff;
  --color-bg-secondary: #f6f7f8;
  --color-bg-hover: #e5ebee;
  --color-border: #edeff1;
  --color-text: #1c1c1c;
  --color-text-secondary: #576f76;
  --color-link: #0045ac;

  /* type */
  --font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  --font-size-sm: 12px;
  --font-size-md: 14px;
  --font-size-lg: 18px;
  --font-size-xl: 24px;

  /* shape and spacing */
  --radius-sm: 4px;
  --radius-md: 8px;
  --radius-lg: 16px;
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

- [ ] **Step 2: Type `client/src/styles/global.css`:**

```css
/* Base styles for the whole app. */
*,
*::before,
*::after {
  box-sizing: border-box; /* width includes padding and border: easier layouts */
}

body {
  margin: 0;
  font-family: var(--font-family);
  font-size: var(--font-size-md);
  color: var(--color-text);
  background: var(--color-bg);
}

a {
  color: var(--color-link);
}

img {
  max-width: 100%; /* images never overflow their box (phones!) */
}

h1,
h2,
h3 {
  margin: 0 0 var(--space-3);
}
```

- [ ] **Step 3: Check it.** With `npm run dev` running, the heading now uses the system font, and the page has no 8px white border around it.

- [ ] **Step 4: Break it.** In `theme.css`, change `--color-text` to `red` and save.
  - Everything turns red without touching any other file. That's the point of variables.
  - Put it back.

**Questions:**
1. What does `var(--color-text)` do if the variable isn't defined?
2. Why is `box-sizing: border-box` easier?
3. Why do we put `max-width: 100%` on `img`?

**Your turn:** add a variable `--color-success: #46a35e;` in the right group of `theme.css`, and tell me where you'd use it.

**Notebook:** `:root { --x: value }` · `var(--x)` · `@media (max-width: 767px) {}` = phone styles · `box-sizing: border-box`

- [ ] **Step 5: Commit:**

```powershell
git add client/src/styles
git commit -m "Shell: add theme variables and global styles"
```

---

### Task 3: Routes and placeholder pages

**Concept (Lab 6, Lab 5):**
- **`<Routes>`** looks at the URL and shows the first `<Route>` whose `path` matches.
- **`:name` in a path** is a URL parameter, read with `useParams()`.
- **`?q=react`** is a query string, read with `useSearchParams()`.
- **`*`** matches anything else, so it's used for the 404 page.
- **`<Link to>`** changes the page without reloading, unlike `<a href>`.

**Files:**
- Create: `client/src/pages/<Name>/<Name>.jsx` for HomePage, CommunityPage, PostPage, CreatePostPage, ProfilePage, SearchPage and NotFoundPage
- Modify: `client/src/App.jsx`

- [ ] **Step 1: Type `client/src/pages/HomePage/HomePage.jsx`:**

```jsx
// Home feed. Placeholder: Team 3 (Voting & Feed) builds the real one.
export function HomePage() {
  return <h1>Home feed</h1>;
}
```

- [ ] **Step 2: Type `client/src/pages/CommunityPage/CommunityPage.jsx`:**

```jsx
import { useParams } from 'react-router';

// Community page. Placeholder: Taher builds the real one.
export function CommunityPage() {
  // For the URL /r/webdev, useParams() returns { name: 'webdev' }.
  const { name } = useParams();
  return <h1>r/{name}</h1>;
}
```

- [ ] **Step 3: Type `client/src/pages/PostPage/PostPage.jsx`:**

```jsx
import { useParams } from 'react-router';

// One post with its comments. Omar builds it in slice 1.
export function PostPage() {
  const { name, postId } = useParams();
  return (
    <h1>
      Post {postId} in r/{name}
    </h1>
  );
}
```

- [ ] **Step 4: Type `client/src/pages/CreatePostPage/CreatePostPage.jsx`:**

```jsx
import { useSearchParams } from 'react-router';

// Create a post. Omar builds it in slice 1.
// /submit?community=webdev preselects the community.
export function CreatePostPage() {
  const [searchParams] = useSearchParams();
  const community = searchParams.get('community');
  return <h1>Create post{community ? ` in r/${community}` : ''}</h1>;
}
```

- [ ] **Step 5: Type `client/src/pages/NotFoundPage/NotFoundPage.jsx`:**

```jsx
import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div>
      <h1>Page not found</h1>
      <Link to="/">Go home</Link>
    </div>
  );
}
```

- [ ] **Step 6: Replace `client/src/App.jsx`:**

```jsx
import { Routes, Route } from 'react-router';
import { HomePage } from './pages/HomePage/HomePage.jsx';
import { CommunityPage } from './pages/CommunityPage/CommunityPage.jsx';
import { PostPage } from './pages/PostPage/PostPage.jsx';
import { CreatePostPage } from './pages/CreatePostPage/CreatePostPage.jsx';
import { ProfilePage } from './pages/ProfilePage/ProfilePage.jsx';
import { SearchPage } from './pages/SearchPage/SearchPage.jsx';
import { NotFoundPage } from './pages/NotFoundPage/NotFoundPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/r/:name" element={<CommunityPage />} />
      <Route path="/r/:name/comments/:postId" element={<PostPage />} />
      <Route path="/submit" element={<CreatePostPage />} />
      <Route path="/u/:username" element={<ProfilePage />} />
      <Route path="/search" element={<SearchPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
```

- [ ] **Step 7: Your turn: write ProfilePage and SearchPage yourself** (the app won't build until you do).
  - `ProfilePage` shows `u/{username}` using `useParams`.
  - `SearchPage` shows `Search results for "{q}"` using `useSearchParams`.
  - Then I review them.

<details><summary>Reference answer (only look after trying)</summary>

```jsx
import { useParams } from 'react-router';

// Profile page. Placeholder: Team 2 builds the real one.
export function ProfilePage() {
  const { username } = useParams();
  return <h1>u/{username}</h1>;
}
```

```jsx
import { useSearchParams } from 'react-router';

// Search results. Placeholder: Team 2 builds the real one.
export function SearchPage() {
  const [searchParams] = useSearchParams();
  const q = searchParams.get('q') || '';
  return <h1>Search results for "{q}"</h1>;
}
```
</details>

- [ ] **Step 8: Check every route** in the browser. Each URL should show the matching text:

| URL | Expected |
|---|---|
| `/` | Home feed |
| `/r/webdev` | r/webdev |
| `/r/webdev/comments/abc` | Post abc in r/webdev |
| `/submit?community=webdev` | Create post in r/webdev |
| `/u/omar` | u/omar |
| `/search?q=cats` | Search results for "cats" |
| `/anything` | Page not found + a working "Go home" link |

- [ ] **Step 9: Break it.** Move the `*` route to the top of the list.
  - Every page now shows "Page not found"? No: react-router v6+ ranks routes, so it still works. The order matters less than in old versions. Good to know for the discussion.
  - Put it back at the bottom anyway, for readability.

**Questions:**
1. Path parameter vs query string: when do you use which?
2. Why `<Link>` and not `<a href>`?
3. What does `useParams()` return for `/r/webdev/comments/abc`?

**Notebook:** `<Route path="/r/:name">` + `useParams()` · `?q=` + `useSearchParams()` · `*` = 404 · `<Link to>` = no reload

- [ ] **Step 10: Commit:**

```powershell
git add client/src
git commit -m "Shell: add routes and placeholder pages"
```

---

### Task 4: UI pieces: Spinner, Button, Input, TextArea, Avatar

**Concept (Lab 5 props, Lab 4 destructuring and rest):**
- A UI piece is a component that **looks the same everywhere** and gets its differences through **props**: `<Button variant="secondary">`.
- `{ variant = 'primary', ...rest }` does two things:
  - It **destructures** the props, giving `variant` a default value.
  - It **collects every other prop** into `rest`, then passes them on with `{...rest}`. That way `onClick`, `disabled`, `aria-label` and so on all just work.
- **`children`** is whatever you put between the tags: `<Button>Post</Button>` → `children = 'Post'`.

**Files:**
- Create: `client/src/components/ui/Spinner/Spinner.jsx` + `.css`
- Create: `client/src/components/ui/Button/Button.jsx` + `.css`
- Create: `client/src/components/ui/Input/Input.jsx`, `TextArea.jsx` and `Input.css`
- Create: `client/src/components/ui/Avatar/Avatar.jsx` + `.css`
- Create: `client/src/pages/UiPreviewPage/UiPreviewPage.jsx`
- Modify: `client/src/App.jsx` (add the preview route)

- [ ] **Step 1: Type `Spinner.jsx`:**

```jsx
import './Spinner.css';

// A spinning circle shown while something loads. size: 'sm' | 'md'
export function Spinner({ size = 'md' }) {
  return <span className={`spinner spinner-${size}`} role="status" aria-label="Loading" />;
}
```

- [ ] **Step 2: Type `Spinner.css`:**

```css
.spinner {
  display: inline-block;
  border: 2px solid var(--color-border);
  border-top-color: var(--color-brand);
  border-radius: 50%;
  animation: spinner-turn 0.8s linear infinite;
}

.spinner-sm {
  width: 16px;
  height: 16px;
}

.spinner-md {
  width: 32px;
  height: 32px;
}

@keyframes spinner-turn {
  to {
    transform: rotate(360deg);
  }
}
```

- [ ] **Step 3: Type `Button.jsx`:**

```jsx
import { Spinner } from '../Spinner/Spinner.jsx';
import './Button.css';

// Reddit-style pill button.
// variant: 'primary' (orange) | 'secondary' (grey) | 'ghost' (transparent) | 'danger'
// size: 'sm' | 'md'. loading: shows a spinner and blocks clicks.
export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  loading = false,
  disabled = false,
  type = 'button',
  children,
  ...rest
}) {
  const classes = ['button', `button-${variant}`, `button-${size}`];
  if (fullWidth) classes.push('button-full');

  return (
    <button type={type} className={classes.join(' ')} disabled={disabled || loading} {...rest}>
      {loading ? <Spinner size="sm" /> : children}
    </button>
  );
}
```

- [ ] **Step 4: Type `Button.css`:**

```css
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  border: none;
  border-radius: var(--radius-pill);
  font-family: inherit;
  font-weight: 600;
  cursor: pointer;
}

.button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.button-md {
  height: 40px; /* big enough to tap on a phone */
  padding: 0 var(--space-4);
  font-size: var(--font-size-md);
}

.button-sm {
  height: 32px;
  padding: 0 var(--space-3);
  font-size: var(--font-size-sm);
}

.button-full {
  width: 100%;
}

.button-primary {
  background: var(--color-brand);
  color: #ffffff;
}

.button-primary:hover:not(:disabled) {
  background: var(--color-brand-hover);
}

.button-secondary {
  background: var(--color-bg-hover);
  color: var(--color-text);
}

.button-ghost {
  background: transparent;
  color: var(--color-text);
}

.button-secondary:hover:not(:disabled),
.button-ghost:hover:not(:disabled) {
  background: var(--color-bg-secondary);
}

.button-danger {
  background: var(--color-danger);
  color: #ffffff;
}
```

- [ ] **Step 5: Type `Input.jsx`:**

```jsx
import { useId } from 'react';
import './Input.css';

// A text field with a label, an error message and an optional "12/300" counter.
// Controlled: the parent gives value + onChange (Lab 5: state lives in the parent).
export function Input({ label, error, value = '', maxLength, ...rest }) {
  // useId makes a unique id so <label htmlFor> points at this exact input.
  const id = useId();

  return (
    <div className="input">
      {label && (
        <label className="input-label" htmlFor={id}>
          {label}
        </label>
      )}
      <input
        id={id}
        className={error ? 'input-field input-field-error' : 'input-field'}
        value={value}
        maxLength={maxLength}
        {...rest}
      />
      <div className="input-footer">
        {error && <span className="input-error">{error}</span>}
        {maxLength && (
          <span className="input-counter">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 6: Type `Input.css`:**

```css
.input {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
}

.input-label {
  font-size: var(--font-size-sm);
  font-weight: 600;
  color: var(--color-text-secondary);
}

.input-field {
  width: 100%;
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg);
  color: var(--color-text);
  font-family: inherit;
  font-size: var(--font-size-md);
}

.input-field:focus {
  outline: none;
  border-color: var(--color-link);
}

.input-field-error {
  border-color: var(--color-danger);
}

.input-footer {
  display: flex;
  justify-content: space-between;
  min-height: 16px;
  font-size: var(--font-size-sm);
}

.input-error {
  color: var(--color-danger);
}

.input-counter {
  margin-left: auto; /* pushes the counter to the right */
  color: var(--color-text-secondary);
}
```

- [ ] **Step 7: Your turn: write `TextArea.jsx` yourself.**
  - It's the same as `Input`, but it uses `<textarea>` with a `rows` prop (default 6), and it reuses `Input.css`.
  - Add `resize: vertical;` for `.input-field` textareas: `textarea.input-field { resize: vertical; min-height: 120px; }` at the end of `Input.css`.

<details><summary>Reference answer</summary>

```jsx
import { useId } from 'react';
import './Input.css';

// Multi-line text field. Same look and props as Input, plus rows.
export function TextArea({ label, error, value = '', maxLength, rows = 6, ...rest }) {
  const id = useId();

  return (
    <div className="input">
      {label && (
        <label className="input-label" htmlFor={id}>
          {label}
        </label>
      )}
      <textarea
        id={id}
        className={error ? 'input-field input-field-error' : 'input-field'}
        value={value}
        maxLength={maxLength}
        rows={rows}
        {...rest}
      />
      <div className="input-footer">
        {error && <span className="input-error">{error}</span>}
        {maxLength && (
          <span className="input-counter">
            {value.length}/{maxLength}
          </span>
        )}
      </div>
    </div>
  );
}
```
</details>

- [ ] **Step 8: Type `Avatar.jsx`:**

```jsx
import './Avatar.css';

// A round picture. With no picture, it shows the first letter of the name.
// size in pixels (default 32).
export function Avatar({ src, name = '?', size = 32 }) {
  const style = { width: size, height: size, fontSize: size / 2.2 };

  if (src) {
    return <img className="avatar" src={src} alt="" style={style} />;
  }
  return (
    <span className="avatar avatar-letter" style={style} aria-hidden="true">
      {name[0].toUpperCase()}
    </span>
  );
}
```

- [ ] **Step 9: Type `Avatar.css`:**

```css
.avatar {
  flex-shrink: 0;
  border-radius: 50%;
  object-fit: cover;
}

.avatar-letter {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: var(--color-brand);
  color: #ffffff;
  font-weight: 700;
}
```

- [ ] **Step 10: Type `client/src/pages/UiPreviewPage/UiPreviewPage.jsx`.** It's a page that shows every piece, so you, Baher and the others can see them.

```jsx
import { useState } from 'react';
import { Button } from '../../components/ui/Button/Button.jsx';
import { Input } from '../../components/ui/Input/Input.jsx';
import { TextArea } from '../../components/ui/Input/TextArea.jsx';
import { Avatar } from '../../components/ui/Avatar/Avatar.jsx';
import { Spinner } from '../../components/ui/Spinner/Spinner.jsx';

// Dev-only page at /dev/ui that shows every UI piece.
export function UiPreviewPage() {
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');

  return (
    <div style={{ display: 'grid', gap: 24, padding: 16, maxWidth: 600 }}>
      <h1>UI pieces</h1>

      <section style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
        <Button>Primary</Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="danger">Danger</Button>
        <Button size="sm">Small</Button>
        <Button loading>Loading</Button>
        <Button disabled>Disabled</Button>
      </section>

      <Input
        label="Title"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        maxLength={300}
        error={title.length === 0 ? 'Title is required' : ''}
      />
      <TextArea label="Body" value={body} onChange={(event) => setBody(event.target.value)} />

      <section style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <Avatar name="omar" />
        <Avatar name="baher" size={48} />
        <Spinner />
      </section>
    </div>
  );
}
```

(Inline `style` is fine on this throwaway preview page only. Lab 5 shows the `style={{ }}` syntax.)

- [ ] **Step 11: Add the route in `App.jsx`.** Add the import, then the route just above the `*` route:

```jsx
import { UiPreviewPage } from './pages/UiPreviewPage/UiPreviewPage.jsx';
```

```jsx
      {import.meta.env.DEV && <Route path="/dev/ui" element={<UiPreviewPage />} />}
```

- [ ] **Step 12: Check it.** Open `/dev/ui`:
  - Every button variant looks different, and the loading one shows a spinner.
  - Typing in Title updates the counter. When it's empty, it shows a red error.
  - The avatars show "O" and "B".

- [ ] **Step 13: Break it.** In `Button.jsx`, remove `{...rest}`.
  - Add `onClick={() => alert('hi')}` to one preview button. Clicking does nothing.
  - Put `{...rest}` back and it works. That's what rest/spread is for.

**Questions:**
1. What is `children` in `<Button>Post</Button>`?
2. Why do Input and TextArea take `value` and `onChange` from the parent instead of having their own `useState`?
3. What would break if `Button` had no `type="button"` default and sat inside a `<form>`?

**Notebook:** props + defaults `({ size = 'md' })` · `...rest` / `{...rest}` · `children` · controlled input = `value` + `onChange` · `useId` for label↔input

- [ ] **Step 14: Commit:**

```powershell
git add client/src
git commit -m "Shell: add Button, Spinner, Input, TextArea and Avatar"
```

---

### Task 5: UI pieces: Modal and Dropdown

**Concept (Lab 5 conditional rendering, Lab 6 useEffect, Lab 3 events):**
- `if (!isOpen) return null;` → a component can draw **nothing**.
- **`useEffect`** runs code **after** React draws, for example adding a keyboard listener. The function it returns **cleans up** by removing the listener, so we never pile up duplicates.
- **`event.stopPropagation()`** stops a click inside the box from "bubbling up" to the dark background, which would close the modal. Event bubbling is from Lab 3.
- **`useRef`** gives us the real DOM element, so we can ask "was this click inside the menu?"

**Files:**
- Create: `client/src/components/ui/Modal/Modal.jsx` + `.css`
- Create: `client/src/components/ui/Dropdown/Dropdown.jsx` + `.css`
- Modify: `client/src/pages/UiPreviewPage/UiPreviewPage.jsx`

- [ ] **Step 1: Type `Modal.jsx`:**

```jsx
import { useEffect } from 'react';
import './Modal.css';

// A popup box over a dark background.
// Closes on: the × button, a click on the dark background, the Escape key.
export function Modal({ isOpen, onClose, title, children }) {
  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown); // cleanup
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal"
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(event) => event.stopPropagation()}
      >
        <div className="modal-header">
          <h2 className="modal-title">{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Type `Modal.css`:**

```css
.modal-backdrop {
  position: fixed;
  inset: 0; /* top, right, bottom, left = 0: covers the whole screen */
  z-index: 200; /* above the navbar (100) */
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--space-4);
  background: rgba(0, 0, 0, 0.5);
}

.modal {
  width: 100%;
  max-width: 480px;
  max-height: 90vh;
  overflow-y: auto;
  border-radius: var(--radius-lg);
  background: var(--color-bg);
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--space-4);
}

.modal-title {
  margin: 0;
  font-size: var(--font-size-lg);
}

.modal-close {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  background: var(--color-bg-secondary);
  font-size: 20px;
  cursor: pointer;
}

.modal-body {
  padding: 0 var(--space-4) var(--space-4);
}
```

- [ ] **Step 3: Type `Dropdown.jsx`:**

```jsx
import { useEffect, useRef, useState } from 'react';
import './Dropdown.css';

// A button that opens a small menu.
// items: [{ label: 'Edit', onClick: () => {...}, danger: false }]
// label: accessible name for the trigger button (e.g. "Post options").
export function Dropdown({ trigger, label, items, align = 'right' }) {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef(null);

  // Close when clicking anywhere outside the menu.
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event) {
      if (!menuRef.current.contains(event.target)) setIsOpen(false);
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  return (
    <div className="dropdown" ref={menuRef}>
      <button
        type="button"
        className="dropdown-trigger"
        onClick={() => setIsOpen((open) => !open)}
        aria-label={label}
        aria-expanded={isOpen}
      >
        {trigger}
      </button>

      {isOpen && (
        <ul className={`dropdown-menu dropdown-menu-${align}`}>
          {items.map((item) => (
            <li key={item.label}>
              <button
                type="button"
                className={item.danger ? 'dropdown-item dropdown-item-danger' : 'dropdown-item'}
                onClick={() => {
                  setIsOpen(false);
                  item.onClick();
                }}
              >
                {item.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Type `Dropdown.css`:**

```css
.dropdown {
  position: relative; /* the menu is positioned against this box */
  display: inline-block;
}

.dropdown-trigger {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 36px;
  height: 36px;
  padding: 0 var(--space-2);
  border: none;
  border-radius: var(--radius-pill);
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
}

.dropdown-trigger:hover {
  background: var(--color-bg-secondary);
}

.dropdown-menu {
  position: absolute;
  top: calc(100% + 4px);
  z-index: 150;
  min-width: 180px;
  margin: 0;
  padding: var(--space-2) 0;
  list-style: none;
  border-radius: var(--radius-md);
  background: var(--color-bg);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
}

.dropdown-menu-right {
  right: 0;
}

.dropdown-menu-left {
  left: 0;
}

.dropdown-item {
  width: 100%;
  min-height: 40px;
  padding: 0 var(--space-4);
  border: none;
  background: transparent;
  color: var(--color-text);
  font-family: inherit;
  font-size: var(--font-size-md);
  text-align: left;
  cursor: pointer;
}

.dropdown-item:hover {
  background: var(--color-bg-secondary);
}

.dropdown-item-danger {
  color: var(--color-danger);
}
```

- [ ] **Step 5: Your turn: show both on the preview page.** In `UiPreviewPage.jsx`:
  1. Add `const [isModalOpen, setIsModalOpen] = useState(false);`
  2. Add a Button that opens the modal, and a `<Modal>` with the title "Test modal" and some text inside.
  3. Add a `<Dropdown trigger="⋯" label="Options" items={[...]} />` with two items. One should be `danger: true` and call `alert('Deleted')`.

<details><summary>Reference answer</summary>

```jsx
import { Modal } from '../../components/ui/Modal/Modal.jsx';
import { Dropdown } from '../../components/ui/Dropdown/Dropdown.jsx';

// inside UiPreviewPage, next to the other useState lines:
const [isModalOpen, setIsModalOpen] = useState(false);

// inside the returned JSX:
<section style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
  <Button onClick={() => setIsModalOpen(true)}>Open modal</Button>
  <Dropdown
    trigger="⋯"
    label="Options"
    items={[
      { label: 'Edit', onClick: () => alert('Edit') },
      { label: 'Delete', onClick: () => alert('Deleted'), danger: true },
    ]}
  />
</section>
<Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Test modal">
  <p>Click outside, press Escape or press × to close.</p>
</Modal>
```
</details>

- [ ] **Step 6: Check it.**
  - **Modal:** opens, and closes with ×, a click outside the box, and Esc. Clicking inside the box does **not** close it.
  - **Dropdown:** opens and closes, and closes when you click elsewhere. "Delete" is red.
  - **At 375px wide:** the modal fits the screen.

- [ ] **Step 7: Break it.** Remove `onClick={(event) => event.stopPropagation()}` from the modal box. Clicking inside now closes it. Explain why, then put it back.

**Questions:**
1. What does the function returned from `useEffect` do, and when does it run?
2. Why `[isOpen, onClose]` at the end of `useEffect`?
3. What is event bubbling, and how does `stopPropagation` stop it?

**Notebook:** `return null` = draw nothing · `useEffect(() => { ...; return cleanup }, [deps])` · bubbling + `stopPropagation()` · `useRef` → real DOM element · `.contains(target)`

- [ ] **Step 8: Commit:**

```powershell
git add client/src
git commit -m "Shell: add Modal and Dropdown"
```

---

### Task 6: The frame: Navbar, LeftSidebar (drawer on phones), PageLayout

**Concept (Lab 5 "sharing data between components"):**
- Two components need the same data. The Navbar's ☰ opens the drawer, and the LeftSidebar shows it.
- So the state lives in their **parent** (`App`) and goes down as props:
  - `isDrawerOpen` goes down to the sidebar.
  - `onMenuClick` and `onClose` are **callbacks** going down; the children call them to change the parent's state.
- This is exactly the PlusButton/MinusButton example in Lab 5.
- **`NavLink`** is a `Link` that knows whether it's the current page, so we can highlight it.

**Files:**
- Create: `client/src/components/Navbar/Navbar.jsx` + `.css`
- Create: `client/src/components/LeftSidebar/LeftSidebar.jsx` + `.css`
- Create: `client/src/components/PageLayout/PageLayout.jsx` + `.css`
- Create: `client/src/App.css`
- Modify: `client/src/App.jsx`, and the 7 placeholder pages (wrap them in `PageLayout`)

- [ ] **Step 1: Type `Navbar.jsx`:**

```jsx
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Button } from '../ui/Button/Button.jsx';
import './Navbar.css';

// Top bar on every page: ☰ (phones), logo, search, Create button.
// Login/avatar come from Team 2 later.
// onMenuClick: called when ☰ is pressed (App opens the sidebar drawer).
export function Navbar({ onMenuClick }) {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  function handleSearch(event) {
    event.preventDefault(); // a form would normally reload the page (Lab 3)
    const trimmed = query.trim();
    if (!trimmed) return;
    // encodeURIComponent makes text URL-safe: "a & b" → "a%20%26%20b"
    navigate(`/search?q=${encodeURIComponent(trimmed)}`);
  }

  return (
    <header className="navbar">
      <button type="button" className="navbar-menu" onClick={onMenuClick} aria-label="Open menu">
        ☰
      </button>

      <Link to="/" className="navbar-logo">
        <span className="navbar-logo-icon" aria-hidden="true">r/</span>
        <span className="navbar-logo-text">reddit clone</span>
      </Link>

      <form className="navbar-search" onSubmit={handleSearch} role="search">
        <input
          className="navbar-search-input"
          type="search"
          placeholder="Search Reddit"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="Search"
        />
      </form>

      <Button variant="ghost" onClick={() => navigate('/submit')}>
        + <span className="navbar-create-text">Create</span>
      </Button>
    </header>
  );
}
```

- [ ] **Step 2: Type `Navbar.css`:**

```css
.navbar {
  position: sticky; /* stays at the top while the page scrolls */
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: var(--space-2);
  height: var(--navbar-height);
  padding: 0 var(--space-4);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg);
}

.navbar-menu {
  width: 40px;
  height: 40px;
  border: none;
  border-radius: 50%;
  background: transparent;
  font-size: 20px;
  cursor: pointer;
}

.navbar-logo {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  flex-shrink: 0;
  color: var(--color-text);
  text-decoration: none;
}

.navbar-logo-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--color-brand);
  color: #ffffff;
  font-weight: 700;
}

.navbar-logo-text {
  font-size: 20px;
  font-weight: 700;
}

.navbar-search {
  flex: 1; /* takes the free space in the middle */
  min-width: 0; /* allowed to shrink on small phones */
  max-width: 560px;
  margin: 0 auto;
}

.navbar-search-input {
  width: 100%;
  height: 40px;
  padding: 0 var(--space-4);
  border: 1px solid transparent;
  border-radius: var(--radius-pill);
  background: var(--color-bg-hover);
  font-family: inherit;
  font-size: var(--font-size-md);
}

.navbar-search-input:focus {
  outline: none;
  border-color: var(--color-link);
  background: var(--color-bg);
}

/* Tablet + desktop: sidebar always visible, so no ☰. */
@media (min-width: 768px) {
  .navbar-menu {
    display: none;
  }
}

/* Phone: save space. */
@media (max-width: 767px) {
  .navbar {
    padding: 0 var(--space-2);
  }

  .navbar-logo-text,
  .navbar-create-text {
    display: none;
  }
}
```

- [ ] **Step 3: Type `LeftSidebar.jsx`:**

```jsx
import { useEffect } from 'react';
import { NavLink } from 'react-router';
import './LeftSidebar.css';

// The menu on the left.
// Tablet/desktop: always visible. Phone: a drawer that slides in when isOpen.
// communities: [{ id, name, iconUrl }] (filled in Task 7).
export function LeftSidebar({ isOpen, onClose, communities = [] }) {
  // Esc closes the drawer.
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // NavLink calls this with { isActive } to decide the class.
  function linkClass({ isActive }) {
    return isActive ? 'left-sidebar-link left-sidebar-link-active' : 'left-sidebar-link';
  }

  return (
    <>
      {isOpen && <div className="left-sidebar-backdrop" onClick={onClose} aria-hidden="true" />}

      <aside className={isOpen ? 'left-sidebar left-sidebar-open' : 'left-sidebar'}>
        <nav className="left-sidebar-section">
          <NavLink to="/" end className={linkClass} onClick={onClose}>
            Home
          </NavLink>
          <NavLink to="/submit" className={linkClass} onClick={onClose}>
            Create Post
          </NavLink>
        </nav>

        <div className="left-sidebar-section">
          <h2 className="left-sidebar-heading">Communities</h2>
          {communities.length === 0 ? (
            <p className="left-sidebar-empty">Communities you join show up here.</p>
          ) : (
            communities.map((community) => (
              <NavLink
                key={community.id}
                to={`/r/${community.name}`}
                className={linkClass}
                onClick={onClose}
              >
                r/{community.name}
              </NavLink>
            ))
          )}
        </div>
      </aside>
    </>
  );
}
```

- [ ] **Step 4: Type `LeftSidebar.css`:**

```css
.left-sidebar {
  position: sticky;
  top: var(--navbar-height);
  flex-shrink: 0;
  width: var(--left-sidebar-width);
  height: calc(100vh - var(--navbar-height));
  overflow-y: auto;
  padding: var(--space-3);
  border-right: 1px solid var(--color-border);
  background: var(--color-bg);
}

.left-sidebar-section {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: var(--space-2) 0;
  border-bottom: 1px solid var(--color-border);
}

.left-sidebar-heading {
  margin: var(--space-1) var(--space-3) var(--space-2);
  font-size: var(--font-size-sm);
  text-transform: uppercase;
  color: var(--color-text-secondary);
}

.left-sidebar-link {
  display: flex;
  align-items: center;
  min-height: 40px;
  padding: 0 var(--space-3);
  border-radius: var(--radius-md);
  color: var(--color-text);
  text-decoration: none;
}

.left-sidebar-link:hover {
  background: var(--color-bg-secondary);
}

.left-sidebar-link-active {
  background: var(--color-bg-hover);
  font-weight: 600;
}

.left-sidebar-empty {
  margin: var(--space-1) var(--space-3);
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
}

.left-sidebar-backdrop {
  display: none;
}

/* Phone: the sidebar becomes a drawer. */
@media (max-width: 767px) {
  .left-sidebar {
    position: fixed;
    left: 0;
    z-index: 90; /* above the page, below the navbar */
    width: 280px;
    max-width: 85vw;
    transform: translateX(-100%); /* hidden off the left edge */
    transition: transform 0.2s ease;
  }

  .left-sidebar-open {
    transform: translateX(0); /* slides in */
  }

  .left-sidebar-backdrop {
    display: block;
    position: fixed;
    inset: var(--navbar-height) 0 0 0;
    z-index: 80;
    background: rgba(0, 0, 0, 0.4);
  }
}
```

- [ ] **Step 5: Type `PageLayout.jsx`:**

```jsx
import './PageLayout.css';

// The middle column, plus an optional right column (desktop only).
// <PageLayout aside={<AboutBox />}>...page content...</PageLayout>
export function PageLayout({ children, aside }) {
  return (
    <div className="page-layout">
      <div className="page-layout-content">{children}</div>
      {aside && <aside className="page-layout-aside">{aside}</aside>}
    </div>
  );
}
```

- [ ] **Step 6: Type `PageLayout.css`:**

```css
.page-layout {
  display: flex;
  gap: var(--space-4);
  max-width: calc(var(--content-max-width) + var(--right-sidebar-width) + var(--space-4));
  margin: 0 auto;
  padding: var(--space-4);
}

.page-layout-content {
  flex: 1;
  min-width: 0;
  max-width: var(--content-max-width);
}

.page-layout-aside {
  flex-shrink: 0;
  width: var(--right-sidebar-width);
}

@media (max-width: 1199px) {
  .page-layout-aside {
    display: none;
  }

  .page-layout-content {
    max-width: none;
  }
}

@media (max-width: 767px) {
  .page-layout {
    padding: var(--space-2);
  }
}
```

- [ ] **Step 7: Type `client/src/App.css`:**

```css
.app-body {
  display: flex; /* sidebar and page side by side */
}

.app-main {
  flex: 1;
  min-width: 0;
}
```

- [ ] **Step 8: Update `App.jsx`.** Add the imports and the state, and wrap the routes:

```jsx
import { useState } from 'react';
import { Routes, Route } from 'react-router';
import { Navbar } from './components/Navbar/Navbar.jsx';
import { LeftSidebar } from './components/LeftSidebar/LeftSidebar.jsx';
// ...the page imports from Task 3 and 4 stay...
import './App.css';

export default function App() {
  // The drawer state lives here because TWO children need it (Lab 5: lift state up).
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  return (
    <>
      <Navbar onMenuClick={() => setIsDrawerOpen((open) => !open)} />
      <div className="app-body">
        <LeftSidebar isOpen={isDrawerOpen} onClose={() => setIsDrawerOpen(false)} />
        <main className="app-main">
          <Routes>
            {/* ...the same <Route> lines as before... */}
          </Routes>
        </main>
      </div>
    </>
  );
}
```

- [ ] **Step 9: Your turn: wrap every placeholder page in `PageLayout`.** Give HomePage an `aside` too. Example for HomePage:

```jsx
import { PageLayout } from '../../components/PageLayout/PageLayout.jsx';

export function HomePage() {
  return (
    <PageLayout aside={<p>About Reddit Clone</p>}>
      <h1>Home feed</h1>
    </PageLayout>
  );
}
```

Do the same for the other 6 pages (no `aside` needed).

- [ ] **Step 10: Check it** at three widths (F12 → Ctrl+Shift+M):

| Width | Expected |
|---|---|
| **1280px** | Sidebar on the left, page in the middle, "About Reddit Clone" on the right of Home. No ☰. |
| **900px** | Sidebar visible, no right column, no ☰. |
| **375px** | ☰ visible, no sidebar. ☰ slides the drawer in with a dark background. Clicking a link, the background or Esc closes it. No sideways scrolling. |

Also check:
- The search box goes to `/search?q=...`.
- "Create" goes to `/submit`.
- The current page is highlighted in the sidebar.

- [ ] **Step 11: Break it.** In `App.jsx`, move `useState` into `Navbar` instead.
  - The sidebar can't know the drawer is open anymore. That's why state lives in the parent.
  - Put it back.

**Questions:**
1. Why does `isDrawerOpen` live in `App` and not in `Navbar`?
2. What is `onClose` for the sidebar: data or a function? Who calls it?
3. Why does `NavLink` for Home need `end`?

**Notebook:** lift state up to the common parent · pass data down, pass callbacks down · `NavLink` + `isActive` · `position: sticky` / `fixed` · `transform: translateX(-100%)`

- [ ] **Step 12: Commit:**

```powershell
git add client/src
git commit -m "Shell: add Navbar, LeftSidebar drawer and PageLayout"
```

---

### Task 7: `api.js` + joined communities in the sidebar

**Concept (Lab 7 fetch/async/await/api.js, Lab 6 useEffect):**
- `api.js` is the **only door to the server**.
- `request()` does the repeated work once:
  - adds the headers
  - turns the JSON response into an object
  - turns an error response into a thrown `Error`, which callers catch with `try/catch`
- Until Team 2's login exists, Taher's server uses `devAuth`, which reads an **`x-user-id`** header. We store a test user id in `localStorage` and send it.
- `useEffect(..., [])` runs **once** after the first draw, so that's where we load data.

**Before starting:**
- Get `server/.env` filled in. Ask Taher for `MONGODB_URI`.
- Set `CLIENT_URL=http://localhost:5173`.
- Set `DEV_USER_ID` to any 24-character hex id, e.g. `64b000000000000000000001`.
- Start the server: `cd server`, `npm install`, `npm run dev`. Check http://localhost:5000/api/health shows `{"ok":true}`.

**Files:**
- Create: `client/src/api/api.js`
- Create: `client/src/components/DevUserBar/DevUserBar.jsx` + `.css`
- Create: `client/.env.example`
- Modify: `client/src/components/LeftSidebar/LeftSidebar.jsx`, `client/src/App.jsx`

- [ ] **Step 1: Type `client/src/api/api.js`:**

```js
// The ONLY place in the frontend that talks to the server.
// Pages and components call these functions; they never call fetch() themselves.

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

// TEMPORARY until Team 2's login: Taher's devAuth reads this header.
export function getDevUserId() {
  return localStorage.getItem('devUserId') || '';
}

export function setDevUserId(id) {
  if (id) localStorage.setItem('devUserId', id);
  else localStorage.removeItem('devUserId');
}

// Sends one request. Adds headers, reads JSON, throws an Error on failure.
async function request(path, options = {}) {
  const devUserId = getDevUserId();
  const isFormData = options.body instanceof FormData;

  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
      ...(devUserId ? { 'x-user-id': devUserId } : {}),
      ...options.headers,
    },
  });

  // Some answers (e.g. 204 No Content) have no body.
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.message || `Request failed (${response.status})`);
  }
  return data;
}

// ---- Communities (Taher's endpoints) ----

// The communities the current user joined: [{ id, name, iconUrl }]
export function getMyCommunities() {
  return request('/api/communities/mine');
}
```

- [ ] **Step 2: Type `client/.env.example`:**

```
# Copy to .env if the server is not on http://localhost:5000
VITE_API_URL=http://localhost:5000
```

- [ ] **Step 3: Load communities in `LeftSidebar.jsx`.** The `communities` prop goes away; the sidebar loads its own list.
  - Replace the first import line and the function's first line, then add the state and the effect:

```jsx
import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import { getMyCommunities } from '../../api/api.js';
import './LeftSidebar.css';

export function LeftSidebar({ isOpen, onClose }) {
  const [communities, setCommunities] = useState([]);
  const [error, setError] = useState('');

  // Load the joined communities once, after the first draw.
  useEffect(() => {
    async function load() {
      try {
        setCommunities(await getMyCommunities());
      } catch (err) {
        setError(err.message);
      }
    }
    load();
  }, []);

  // ...the Esc useEffect and linkClass stay the same...
```

  Then, in the Communities section, show the error first:

```jsx
          {error ? (
            <p className="left-sidebar-empty">Couldn't load communities: {error}</p>
          ) : communities.length === 0 ? (
            <p className="left-sidebar-empty">Communities you join show up here.</p>
          ) : (
            communities.map((community) => (
              /* ...same NavLink as before... */
            ))
          )}
```

- [ ] **Step 4: Type `DevUserBar.jsx`.** It's a thin bar (dev only) for pasting a test user id:

```jsx
import { useState } from 'react';
import { getDevUserId, setDevUserId } from '../../api/api.js';
import './DevUserBar.css';

// DEV ONLY until Team 2's login exists: choose which test user you are.
export function DevUserBar() {
  const [id, setId] = useState(getDevUserId());

  function handleSave(event) {
    event.preventDefault();
    setDevUserId(id.trim());
    window.location.reload(); // reload so every page loads as the new user
  }

  return (
    <form className="dev-user-bar" onSubmit={handleSave}>
      <label htmlFor="dev-user-id">Dev user id</label>
      <input
        id="dev-user-id"
        value={id}
        onChange={(event) => setId(event.target.value)}
        placeholder="empty = DEV_USER_ID from server/.env"
      />
      <button type="submit">Use</button>
    </form>
  );
}
```

- [ ] **Step 5: Type `DevUserBar.css`:**

```css
.dev-user-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-4);
  background: #fff4cc;
  font-size: var(--font-size-sm);
}

.dev-user-bar input {
  flex: 1;
  min-width: 0;
  max-width: 320px;
  padding: 2px var(--space-2);
  font-family: monospace;
}
```

- [ ] **Step 6: Show it in `App.jsx`** above the Navbar, in dev only:

```jsx
import { DevUserBar } from './components/DevUserBar/DevUserBar.jsx';
```

```jsx
      {import.meta.env.DEV && <DevUserBar />}
      <Navbar onMenuClick={() => setIsDrawerOpen((open) => !open)} />
```

- [ ] **Step 7: Check it, with the server running.**
  1. Open http://localhost:5000/dev (Taher's test page) and join or create a community as the dev user.
  2. Refresh the app. The community appears in the sidebar, and clicking it goes to `/r/<name>`.
  3. **Stop the server** and refresh. The sidebar shows "Couldn't load communities: Failed to fetch" instead of crashing.

- [ ] **Step 8: Break it.** In `request()`, remove `await` before `fetch`.
  - Read the error: `response.json is not a function`. Without `await` you get a *Promise*, not the response (Lab 7).
  - Put it back.

**Questions:**
1. Why does only `api.js` call `fetch`?
2. What does `request()` do when the server answers 404?
3. Why is the empty `[]` at the end of `useEffect` important here?
4. Is `x-user-id` safe for real use? Why is it OK only temporarily?

**Your turn:** add a function `getCommunity(name)` to `api.js` that calls `GET /api/communities/:name`. Then explain what `encodeURIComponent` would protect against if you used it there.

<details><summary>Reference answer</summary>

```js
// One community with isMember / isModerator / isBanned for the current user.
export function getCommunity(name) {
  return request(`/api/communities/${encodeURIComponent(name)}`);
}
```

`encodeURIComponent` stops a name with `/`, `?` or `#` in it from changing the URL's meaning. Example: `a/b` would otherwise request a different path.
</details>

**Notebook:** `api.js` = one door · `async/await` + `try/catch` · `!response.ok` → `throw` · `useEffect(fn, [])` = once on load · `localStorage` · `devAuth` + `x-user-id` = temporary

- [ ] **Step 9: Commit:**

```powershell
git add client
git commit -m "Shell: add api.js, dev user bar and joined communities in sidebar"
```

---

### Task 8: Final check and pull request

- [ ] **Step 1: Run the checks** in `client/`:

```powershell
npm run build
npm run lint
```

Expected: the build says `built in ...`, and lint shows no errors.

- [ ] **Step 2: Full browser pass at 375px and 1280px.**
  - Every route from Task 3 works.
  - `/dev/ui` shows every piece.
  - The drawer works on phone.
  - The sidebar loads communities.
  - Nothing scrolls sideways.

- [ ] **Step 3: Explain the whole slice out loud** (or write it down), before you push:
  - the start chain: `index.html` → `main.jsx` → `App.jsx` → page
  - where state lives and why
  - what `api.js` does

- [ ] **Step 4: Push and open the PR:**

```powershell
git push -u origin feature/shell
```

Then open the pull request on GitHub, ask Baher to review it, and merge after his approval.

- [ ] **Step 5: Tell the group** the shell is on `main`:
  - Pages go in `client/src/pages/`.
  - UI pieces are in `components/ui/`, previewed at `/dev/ui`.
  - All server calls go through `api.js`.
