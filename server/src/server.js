import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';
import { startSocket, stopSocket } from './socket.js';

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // The chat's live connection (socket.io) shares the same server and port.
  startSocket(server);

  // Docker and Kubernetes stop a container by sending SIGTERM.
  // Finish the requests already running, then exit, instead of being killed mid-request.
  // stopSocket closes the chat connections AND the http server: open chat
  // connections never end on their own, so server.close() alone would wait forever.
  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down');
    stopSocket(() => process.exit(0));
  });
} catch (err) {
  console.error('Could not start the server:', err.message);
  process.exit(1);
}
