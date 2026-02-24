export interface ServerRecord {
  id: number; name: string; host: string; port: number;
  environment: 'production' | 'staging' | 'dev';
  description: string | null; is_active: number;
  created_at: string; updated_at: string;
}

export interface User { id: number; username: string; email: string; role: string }

export interface AuthResponse {
  accessToken: string; refreshToken: string; user: User;
}

export interface ApiError {
  error: { code: string; message: string; details?: Record<string, string[]> }
}
