import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

const PORT = process.env.PORT || 5000;

try {
  await connectDB();
  const server = app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });

  // Docker and Kubernetes stop a container by sending SIGTERM.
  // Finish the requests already running, then exit, instead of being killed mid-request.
  process.on('SIGTERM', () => {
    console.log('SIGTERM received, shutting down');
    server.close(() => process.exit(0));
  });
} catch (err) {
  console.error('Could not start the server:', err.message);
  process.exit(1);
}
