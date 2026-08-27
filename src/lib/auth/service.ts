import { getChatRepository } from '@/lib/db/factory';
import { LocalChatRepository } from '@/lib/db/local-repo';
import { SupabaseChatRepository } from '@/lib/db/supabase-repo';
import { AuthUser, AuthSession, SignUpInput, SignInInput } from '@/types/auth';
import { hashPassword, verifyPassword, generateToken, verifyToken } from './crypto';
import crypto from 'crypto';

export class AuthService {
  static async signUp(input: SignUpInput): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    const password = input.password;
    const name = input.name?.trim() || email.split('@')[0] || 'User';

    if (!email || !password) {
      throw new Error('Email and password are required');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters');
    }

    const repo = await getChatRepository();

    if (repo.mode === 'supabase') {
      const supabaseRepo = repo as SupabaseChatRepository;
      const { data, error } = await supabaseRepo.supabase.auth.signUp({
        email,
        password,
        options: {
          data: { name },
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      const user = data.user;
      if (!user) {
        throw new Error('Failed to create user with Supabase');
      }

      // Check if user already exists in Supabase (identities array is empty)
      if (user.identities && user.identities.length === 0) {
        throw new Error('An account with this email already exists. Please switch to the Sign In tab.');
      }

      const authUser: AuthUser = {
        id: user.id,
        email: user.email || email,
        name: user.user_metadata?.name || name,
        isGuest: false,
        authMode: 'supabase',
        created_at: user.created_at || new Date().toISOString(),
      };

      const token = data.session?.access_token || generateToken({ user: authUser });
      return {
        user: authUser,
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };
    }

    // Local DB Auth
    const localRepo = repo as LocalChatRepository;
    const db = localRepo.readDb();

    const existingUser = db.users.find((u) => u.email.toLowerCase() === email);
    if (existingUser) {
      throw new Error('An account with this email already exists. Please switch to the Sign In tab.');
    }

    const { hash, salt } = hashPassword(password);
    const userId = crypto.randomUUID();
    const now = new Date().toISOString();

    const newLocalUser = {
      id: userId,
      email,
      name,
      passwordHash: hash,
      salt,
      isGuest: false,
      created_at: now,
    };

    db.users.push(newLocalUser);
    localRepo.writeDb(db);

    const authUser: AuthUser = {
      id: userId,
      email,
      name,
      isGuest: false,
      authMode: 'local',
      created_at: now,
    };

    const token = generateToken({ user: authUser });
    return {
      user: authUser,
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  static async signIn(input: SignInInput): Promise<AuthSession> {
    const email = input.email.trim().toLowerCase();
    const password = input.password;

    if (!email || !password) {
      throw new Error('Email and password are required');
    }

    const repo = await getChatRepository();

    if (repo.mode === 'supabase') {
      const supabaseRepo = repo as SupabaseChatRepository;
      const { data, error } = await supabaseRepo.supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. If you haven\'t created an account yet, please click the Sign Up tab.');
        }
        if (error.message.includes('Email not confirmed')) {
          throw new Error('Please verify your email address via the confirmation link sent by Supabase, or continue in Guest mode.');
        }
        throw new Error(error.message);
      }

      const user = data.user;
      if (!user) {
        throw new Error('User not found in Supabase');
      }

      const authUser: AuthUser = {
        id: user.id,
        email: user.email || email,
        name: user.user_metadata?.name || email.split('@')[0] || 'User',
        isGuest: false,
        authMode: 'supabase',
        created_at: user.created_at || new Date().toISOString(),
      };

      const token = data.session?.access_token || generateToken({ user: authUser });
      return {
        user: authUser,
        token,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      };
    }

    // Local DB Auth
    const localRepo = repo as LocalChatRepository;
    const db = localRepo.readDb();

    const user = db.users.find((u) => u.email.toLowerCase() === email);
    if (!user) {
      throw new Error('Invalid email or password. If you haven\'t created an account yet, please click the Sign Up tab.');
    }

    const isValid = verifyPassword(password, user.passwordHash, user.salt);
    if (!isValid) {
      throw new Error('Invalid email or password. Please check your credentials.');
    }

    const authUser: AuthUser = {
      id: user.id,
      email: user.email,
      name: user.name,
      isGuest: user.isGuest,
      authMode: 'local',
      created_at: user.created_at,
    };

    const token = generateToken({ user: authUser });
    return {
      user: authUser,
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  static async createGuestSession(): Promise<AuthSession> {
    const guestId = crypto.randomUUID();
    const shortCode = guestId.slice(0, 6);
    const authUser: AuthUser = {
      id: guestId,
      email: `guest_${shortCode}@chat.local`,
      name: `Guest (${shortCode})`,
      isGuest: true,
      authMode: 'local',
      created_at: new Date().toISOString(),
    };

    const token = generateToken({ user: authUser });
    return {
      user: authUser,
      token,
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  static verifySessionToken(token: string): AuthUser | null {
    const decoded = verifyToken<{ user: AuthUser }>(token);
    return decoded?.user || null;
  }
}
