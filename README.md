# Reddit Clone

A minimal Reddit clone built for the **CSE343 Web Development** course project (Fall 26), using the **MERN** stack.

Users can sign up, create and join communities, create text / image / link posts, vote, write nested comments, search, and summarize posts with AI.

## Team

| Area | Members | Folder |
|---|---|---|
| Frontend | Omar, Baher | `client/` |
| Database | Taher, Joe | `server/` (models) |
| Backend | Etribby, Marwan | `server/` |

## Tech stack

- **Frontend:** React (Vite), react-router, plain CSS, `fetch` + `async/await`
- **Backend:** Node.js, Express, JWT auth, bcrypt
- **Database:** MongoDB with Mongoose
- **API contract & docs:** Postman collection
- **Image uploads:** Cloudinary

## Project structure

```
client/   React frontend
server/   Express backend (coming soon)
docs/     Planning documents and briefs
```

## Running the frontend

```bash
cd client
npm install
npm run dev
```

Then open the URL Vite prints (usually http://localhost:5173).

## How we work

- **Never push directly to `main`.** Create a branch per task, e.g. `feature/O2-navbar` or `feature/B1-theme`.
- Open a **Pull Request** when the task is done and ask your teammate to review it.
- All network calls from the frontend go through `client/src/api/api.js`.
- Read [`docs/BAHER_FRONTEND_BRIEF.md`](docs/BAHER_FRONTEND_BRIEF.md) for the full frontend plan and conventions.
