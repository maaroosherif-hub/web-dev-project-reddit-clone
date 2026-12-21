import { io } from 'socket.io-client';
import { BASE_URL, getToken } from './api.js';

// ONE live connection to the server for the chat, shared by every component.
// It is tied to the login token: log in → connect, log out → disconnect,
// another account → a new connection.
let socket = null;
let socketToken = '';

// Call it inside a useEffect that depends on the user. Returns null for a guest.
export function getSocket() {
  const token = getToken();
  if (token === socketToken) return socket;

  socket?.disconnect();
  socket = null;
  socketToken = token;

  if (token) {
    // BASE_URL "" (the Docker build) = the same address as the website.
    // transports: websocket only, so every message of one browser goes to the
    // same server copy, even with several copies behind a load balancer.
    socket = io(BASE_URL || undefined, { auth: { token }, transports: ['websocket'] });
  }
  return socket;
}
