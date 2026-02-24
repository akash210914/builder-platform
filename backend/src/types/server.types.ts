export interface ServerRecord {
  id: number;
  name: string;
  host: string;
  port: number;
  environment: 'production' | 'staging' | 'dev';
  description: string | null;
  is_active: number;
  created_at: string;
  updated_at: string;
}

export interface SSHCredentialRecord {
  id: number;
  server_id: number;
  username: string;
  auth_type: 'key' | 'password';
  private_key_enc: string | null;
  password_enc: string | null;
  passphrase_enc: string | null;
}

export interface CreateServerRequest {
  name: string;
  host: string;
  port?: number;
  environment?: 'production' | 'staging' | 'dev';
  description?: string;
  ssh: {
    username: string;
    auth_type: 'key' | 'password';
    private_key?: string;
    password?: string;
    passphrase?: string;
  };
}

export interface UpdateServerRequest {
  name?: string;
  host?: string;
  port?: number;
  environment?: 'production' | 'staging' | 'dev';
  description?: string;
  is_active?: boolean;
}
