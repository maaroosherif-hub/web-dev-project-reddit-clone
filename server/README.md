# Server

The Express + MongoDB API for the Reddit clone.

## Run it

```bash
cd server
npm install
cp .env.example .env
```

Fill in `.env`:

- `MONGODB_URI`: the MongoDB Atlas connection string (ask Team 3)
- `PORT`: the API port, `5000` by default
- `CLIENT_URL`: the React app's address, allowed by CORS

Then start it:

```bash
npm run dev
```

`npm run dev` restarts the server when a file changes. `npm start` runs it without watching.

Check it works: open http://localhost:5000/api/health, it should show `{"ok":true}`.

## Mac users: port 5000

macOS uses port 5000 for AirPlay Receiver, so requests to `localhost:5000` reach AirPlay instead of our server (you get a `403`).
Either turn it off in System Settings → General → AirDrop & Handoff → AirPlay Receiver,
or use another `PORT` in `.env` and set `VITE_API_URL` in the client to match.

## Folders

```
src/
  server.js        loads .env, connects to MongoDB, starts listening
  app.js           Express app: middleware, routes, 404 and error handler
  config/db.js     connects to MongoDB
  config/mongoose.js  makes every model return "id" instead of "_id"
```

## Adding your feature

Put your files in `src/models`, `src/controllers` and `src/routes`, then mount your router in `app.js`.

Errors: throw an error with a `status` and it is sent back as `{ "message": "..." }`.
Any error without a status becomes a `500`.
