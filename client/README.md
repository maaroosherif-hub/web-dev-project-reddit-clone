# Client (the website)

The shared React website. **Every feature builds its pages here**, inside the frame that is already in place (navbar, sidebar, layout).

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # must pass before every PR
npm run lint     # must pass before every PR
```

The server must be running too (see the main README), or data won't load.

## What's already here

| Folder | What | Use it for |
|---|---|---|
| `src/App.jsx` | The frame (Navbar + LeftSidebar) and the **map of every route** | Find the page you own |
| `src/pages/` | One folder per page. Most are **placeholders** waiting for their owner | Replace your placeholder with the real page |
| `src/components/ui/` | Button, Input, TextArea, Avatar, Spinner, Modal, Dropdown | **Reuse these**, don't make new buttons. See them all at `/dev/ui` |
| `src/components/PageLayout/` | Middle column + optional right column | Wrap your page: `<PageLayout aside={...}>` |
| `src/api/api.js` | **The only place that talks to the server** | Add one function per endpoint you need |
| `src/styles/theme.css` | Colours, sizes, spacing as variables | Always `var(--color-brand)`, never raw colours |
| `src/components/DevUserBar/` | Yellow bar (dev only) to pretend to be another user | Testing "only the author can..." until login exists |

## Who owns which page

| Route | Page | Owner |
|---|---|---|
| `/` | `HomePage` | Team 3 (Feed) |
| `/r/:name` | `CommunityPage` | Taher |
| `/r/:name/mod` | `ModToolsPage` | Taher |
| `/r/:name/comments/:postId` | `PostPage` | Omar (Posts) + Baher (comments under it) |
| `/submit` | `CreatePostPage` | Omar |
| `/u/:username` | `ProfilePage` | Team 2 |
| `/search?q=` | `SearchPage` | Team 2 |

## Adding your feature

1. `git switch main` → `git pull` → `git switch -c feature/<feature>-<task>`
2. Replace your placeholder page (or add a new route in `App.jsx` and tell the group).
3. Add your server calls to `api.js`:

   ```js
   export function getCommunity(name) {
     return request(`/api/communities/${encodeURIComponent(name)}`);
   }
   ```

   `request()` adds the headers, turns the answer into data, and **throws an Error with the server's message**, so use `try/catch` in your page.
4. Rules: one `.css` file per component, class names start with the component name (`post-card-title`), works at **375px** and **1280px**.
5. `npm run build` + `npm run lint`, then open a PR and get it reviewed.

## Login (temporary)

Until Team 2's login exists, the server uses `devAuth`: `api.js` sends the `x-user-id` header from the yellow Dev user bar (empty = `DEV_USER_ID` in `server/.env`). When login is ready, only `api.js` changes: pages stay the same.
