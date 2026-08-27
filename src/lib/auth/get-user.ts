import { NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { AuthService } from './service';
import { AuthUser } from '@/types/auth';

export async function getCurrentUser(req?: NextRequest): Promise<AuthUser | null> {
  try {
    const cookieStore = await cookies();
    let token = cookieStore.get('auth_token')?.value;

    if (!token && req) {
      const authHeader = req.headers.get('Authorization');
      if (authHeader?.startsWith('Bearer ')) {
        token = authHeader.substring(7);
      }
      if (!token) {
        token = req.headers.get('x-user-token') || undefined;
      }
    }

    if (!token) return null;
    return AuthService.verifySessionToken(token);
  } catch {
    return null;
  }
}
