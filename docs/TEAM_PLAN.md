# Reddit Clone Team Plan

Three teams of two. Each team owns two features, and **each person owns one feature end to end**: React page, `api.js` calls, Express routes, MongoDB model. The doctor grades each person on their own share, so every person gets the same amount of work.

## 1. Teams

| Team | Members | Feature A | Feature B | Bonus (both together) |
| --- | --- | --- | --- | --- |
| Team 1 | Omar, Baher | Posts | Comments | Deployment |
| Team 2 | Etribby, Marwan | Auth & Profiles | Search & AI | Chat |
| Team 3 | Taher, Joe | Communities & Moderation | Voting & Feed | 2 extra features: saved posts, notifications |

Inside each team, one person takes Feature A and the other takes Feature B. Decide inside the team and tell the group.

## 2. What each feature includes

**Must have** = the PDF requirement. **Go deeper** = pick at least 2 (the doctor wants more than the minimum).

| Feature | Must have | Go deeper (pick 2+) |
| --- | --- | --- |
| Posts | Create post (text / image / link, images on Cloudinary), PostCard, post page, edit/delete your own post | Link previews, markdown, drafts, soft delete |
| Comments | Comment, nested replies (recursive tree), edit/delete your own, moderator removal shows [removed] | Comment votes, collapse threads, sort Best/New, load more replies |
| Auth & Profiles | Sign up / log in modals, bcrypt hashing, JWT, `requireAuth` middleware, profile page, edit profile | Google sign-in, login rate limiting, token expiry + auto logout, password rules on both sides |
| Search & AI | Search bar with live dropdown, results page (communities, users), MongoDB text indexes, AI post summary (key only on the server) | "Ask r/community" (RAG), mod assistant agent, FastAPI AI microservice, search posts |
| Communities & Moderation | Create community, community page, join/leave, member count, joined list in sidebar, creator = moderator who can remove posts/comments (checked on the server) | Community rules, banner/icon upload, ban users, mod tools page |
| Voting & Feed | Vote buttons (instant UI), one vote per user, atomic score update, home feed, New/Top sorting, pagination | Hot ranking, infinite scroll, Top by day/week/all, karma |

## 3. Rules (strict)

1. **Full-stack only.** You build your feature's UI, API calls, routes, model and Postman docs. Nobody does only frontend or only backend.
2. **Your feature is yours.** Nobody writes code in another person's feature without asking them first.
3. **Agree before you build.** Any endpoint or data someone else uses goes in Postman first: URL, body, example response. The API returns `id`, not `_id`.
4. **Git:**
    - Never push to `main`.
    - One branch per task: `feature/<feature>-<task>`.
    - Open a pull request and get it reviewed by your teammate before merging.
    - Commit only from your own GitHub account.
    - Never commit `node_modules` or `.env`.
5. **Understand every line.** If you can't explain it, don't commit it. AI is allowed for learning, not for pasting.
6. **Same stack for everyone:** React (Vite) + plain CSS, Express, MongoDB/Mongoose, JWT. No new library or framework without the group agreeing (the AI microservice is the only exception).
7. **Blocked?** Say it in the group straight away. Don't wait silently and don't do the other person's part.
8. **Done means:**
    - Works with the real backend, not just mock data.
    - Works on phone (375px) and desktop.
    - Shows loading, empty and error states.
    - The server validates input and checks permissions.
    - Endpoints are in Postman and models are in the schema diagram.
    - Merged through a reviewed PR.

## 4. Order of work (no deadlines)

1. **Shared base, one piece per team:**
    - Team 1: theme + UI pieces.
    - Team 2: signup/login backend + `requireAuth`.
    - Team 3: server skeleton + MongoDB Atlas.

    The React shell (routing, navbar, sidebar) is already in the repo.
2. Everyone builds their **Must have**.
3. Switch each feature from mock data to the real backend.
4. **Go deeper** items.
5. Team bonus.
6. Final: schema diagram, API docs, contributions list, and practice explaining your code.
