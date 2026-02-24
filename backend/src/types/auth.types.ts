export interface JWTPayload {
  userId: number;
  username: string;
  role: 'admin' | 'viewer';
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface TokenResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: number;
    username: string;
    email: string;
    role: string;
  };
}

export interface UserRecord {
  id: number;
  username: string;
  email: string;
  password_hash: string;
  role: 'admin' | 'viewer';
  created_at: string;
  updated_at: string;
}
