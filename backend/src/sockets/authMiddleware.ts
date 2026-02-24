import { Socket } from 'socket.io';
import { authService } from '../services/auth/AuthService';

export function socketAuthMiddleware(socket: Socket, next: (err?: Error) => void): void {
  const token = socket.handshake.auth?.token as string | undefined;

  if (!token) {
    next(new Error('Authentication required'));
    return;
  }

  try {
    const payload = authService.verifyAccessToken(token);
    socket.data.user = payload;
    next();
  } catch {
    next(new Error('Invalid or expired token'));
  }
}
