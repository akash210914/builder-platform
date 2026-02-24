import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { getDb } from '../../db';
import { env } from '../../config/env';
import { JWTPayload, TokenResponse, UserRecord } from '../../types/auth.types';

const ACCESS_TOKEN_EXPIRY = '15m';
const REFRESH_TOKEN_EXPIRY_DAYS = 7;

export class AuthService {
  async login(username: string, password: string): Promise<TokenResponse> {
    const db = getDb();
    const user = db
      .prepare('SELECT * FROM users WHERE username = ?')
      .get(username) as UserRecord | undefined;

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const valid = await bcrypt.compare(password, user.password_hash);
    if (!valid) {
      throw new Error('Invalid credentials');
    }

    const accessToken = this.generateAccessToken(user);
    const { token, hash } = this.generateRefreshToken();

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + REFRESH_TOKEN_EXPIRY_DAYS);

    db.prepare(
      'INSERT INTO refresh_tokens (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
    ).run(user.id, hash, expiresAt.toISOString());

    return {
      accessToken,
      refreshToken: token,
      user: { id: user.id, username: user.username, email: user.email, role: user.role },
    };
  }

  async refresh(refreshToken: string): Promise<{ accessToken: string }> {
    const db = getDb();
    const hash = this.hashToken(refreshToken);

    const record = db
      .prepare(
        `SELECT rt.*, u.username, u.role FROM refresh_tokens rt
         JOIN users u ON u.id = rt.user_id
         WHERE rt.token_hash = ? AND rt.revoked_at IS NULL AND rt.expires_at > datetime('now')`
      )
      .get(hash) as (UserRecord & { user_id: number }) | undefined;

    if (!record) {
      throw new Error('Invalid or expired refresh token');
    }

    // Rotate: revoke old, issue new
    db.prepare("UPDATE refresh_tokens SET revoked_at = datetime('now') WHERE token_hash = ?").run(
      hash
    );

    const accessToken = this.generateAccessToken({
      id: record.user_id,
      username: record.username,
      role: record.role,
    } as UserRecord);

    return { accessToken };
  }

  logout(refreshToken: string): void {
    const db = getDb();
    const hash = this.hashToken(refreshToken);
    db.prepare("UPDATE refresh_tokens SET revoked_at = datetime('now') WHERE token_hash = ?").run(
      hash
    );
  }

  private generateAccessToken(user: Pick<UserRecord, 'id' | 'username' | 'role'>): string {
    const payload: JWTPayload = { userId: user.id, username: user.username, role: user.role };
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: ACCESS_TOKEN_EXPIRY });
  }

  private generateRefreshToken(): { token: string; hash: string } {
    const token = crypto.randomBytes(64).toString('hex');
    const hash = this.hashToken(token);
    return { token, hash };
  }

  private hashToken(token: string): string {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  verifyAccessToken(token: string): JWTPayload {
    return jwt.verify(token, env.JWT_SECRET) as JWTPayload;
  }

  async createUser(username: string, email: string, password: string, role: 'admin' | 'viewer' = 'admin'): Promise<void> {
    const db = getDb();
    const hash = await bcrypt.hash(password, 12);
    db.prepare('INSERT INTO users (username, email, password_hash, role) VALUES (?, ?, ?, ?)').run(
      username,
      email,
      hash,
      role
    );
  }

  getUserCount(): number {
    const db = getDb();
    const result = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
    return result.count;
  }
}

export const authService = new AuthService();
