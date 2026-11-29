
import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function getSocket(token?: string | null): Socket {
  if (!socket) {
    // For socket.io, we connect to the same origin (Next.js rewrites handle proxying)
    // or use explicit NEXT_PUBLIC_WS_URL if set for direct backend connection
    const configuredWs = process.env.NEXT_PUBLIC_WS_URL;
    const browserOrigin = typeof window !== 'undefined' ? window.location.origin : undefined;
    const wsUrl = configuredWs || browserOrigin || '';
    
    socket = io(wsUrl, {
      auth: { token: token || undefined },
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
      autoConnect: false,
      transports: ['websocket', 'polling'],
    });
  }

  if (token && socket) {
    socket.auth = { token };
    socket.emit('auth', token);
  }

  return socket;
}

export function disconnectSocket(): void {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
}
