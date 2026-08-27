export type AuthMode = 'supabase' | 'local';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  isGuest: boolean;
  authMode: AuthMode;
  created_at: string;
}

export interface AuthSession {
  user: AuthUser;
  token: string;
  expiresAt: string;
}

export interface SignUpInput {
  email: string;
  password: string;
  name?: string;
}

export interface SignInInput {
  email: string;
  password: string;
}
