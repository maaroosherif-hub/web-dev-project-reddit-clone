# Reddit Clone

A Reddit clone built for the **CSE343 Web Development** course project (Fall 26), using the **MERN** stack (MongoDB, Express, React, Node).

## Team

Each person owns one feature end to end (frontend + backend + database).

| Team | Members | Features |
|---|---|---|
| Team 1 | Omar, Baher | Posts, Comments |
| Team 2 | Etribby, Marwan | Auth & Profiles, Search & AI |
| Team 3 | Taher, Joe | Communities & Moderation, Voting & Feed |

**Read [`docs/TEAM_PLAN.md`](docs/TEAM_PLAN.md) before writing any code.** It has the features, the rules and the order of work.

## Tech stack

- **Frontend:** React (Vite), react-router, plain CSS
- **Backend:** Node.js, Express, JWT, bcrypt
- **Database:** MongoDB with Mongoose
- **API docs:** Postman collection
- **Image uploads:** Cloudinary

## Project structure

```
client/     the website everyone builds into (React + Vite) → see client/README.md
server/     the shared API (Express + MongoDB)               → see server/README.md
comments/   Baher's practice app (moves into client/ and server/)
docs/       team plan and design specs
```

## Run it on your laptop

You need **Node.js** installed. Run the server and the website in **two terminals**.

**1. Server** (first time: create `server/.env` from `server/.env.example`; ask Taher for the database string):

```bash
cd server
npm install
npm run dev
```

You should see `Connected to MongoDB` and `Server running on http://localhost:5000`.
Check: http://localhost:5000/api/health shows `{"ok":true}`.
Taher's communities test page: http://localhost:5000/dev

**2. Website:**

```bash
cd client
npm install
npm run dev
```

Open http://localhost:5173. The UI pieces showroom is at http://localhost:5173/dev/ui.

### If the server can't connect to MongoDB

| Error | Cause | Fix |
|---|---|---|
| `querySrv ECONNREFUSED _mongodb._tcp...` | Your router's DNS refuses the lookup that `mongodb+srv://` needs (common on home routers in Egypt) | Use the **non-SRV** connection string (`mongodb://host1:27017,host2:27017,host3:27017/?ssl=true&authSource=admin&replicaSet=...`). Ask Omar or Taher for it. Or set Windows DNS to 8.8.8.8 / 1.1.1.1. |
| `Could not connect to any servers... IP that isn't whitelisted` | Atlas only lets in allowed IPs | Atlas → Database & Network Access → IP Access List → Add IP Address → Add Current IP Address (comment: your name) |
| `bad auth` / `authentication failed` | Wrong password, or `<db_password>` brackets left in the string | Fix the password in `server/.env` |
| `Cannot GET /` at localhost:5000 | Normal: the server only answers `/api/...` | Open `/api/health` instead |

`server/.env` holds the database password. It is in `.gitignore`: **never commit it or share it in the group.**

## How we work

- **Never push directly to `main`.** One branch per task: `feature/<feature>-<task>`.
- Open a **pull request** and get it reviewed by your teammate before merging.
- Commit only from your own GitHub account.
