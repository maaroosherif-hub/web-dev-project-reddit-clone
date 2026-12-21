import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import Conversation from './models/Conversation.js';

// Live updates for the chat. Sending a message is still a normal POST request;
// the socket only PUSHES things to the browser (new message, typing, read).
let io = null;

// Every logged-in user's sockets join the room "user:<id>", so we can reach
// all their open tabs at once without keeping our own list of sockets.
const roomOf = (userId) => `user:${userId}`;

export function startSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL },
  });

  // Runs once when a browser connects. Same check as middleware/auth.js:
  // the token must be signed with our JWT_SECRET and not expired.
  io.use((socket, next) => {
    try {
      const payload = jwt.verify(socket.handshake.auth?.token, process.env.JWT_SECRET);
      socket.data.user = { id: payload.id, username: payload.username };
      next();
    } catch {
      next(new Error('You need to log in'));
    }
  });

  io.on('connection', (socket) => {
    const me = socket.data.user;
    socket.join(roomOf(me.id));

    // "I'm typing in this chat" → tell the other person. Nothing is saved.
    socket.on('typing', async ({ conversationId } = {}) => {
      try {
        const conversation = await Conversation.findOne({ _id: conversationId, participants: me.id })
          .select('participants')
          .lean();
        if (!conversation) return; // not my chat (or a bad id): ignore it

        const other = conversation.participants.find((id) => id.toString() !== me.id);
        sendToUser(other, 'typing', { conversationId, userId: me.id });
      } catch {
        // A broken id from the browser: nothing to do.
      }
    });
  });

  return io;
}

// Sends an event to every open tab of one user. Does nothing before startSocket().
export function sendToUser(userId, event, data) {
  io?.to(roomOf(userId)).emit(event, data);
}

// Closes all sockets (used when the server shuts down).
export function stopSocket(callback) {
  if (io) io.close(callback);
  else callback();
}
