import { IChatRepository } from './interface';
import { LocalChatRepository } from './local-repo';
import { SupabaseChatRepository } from './supabase-repo';
import { SystemStatus } from '@/types/chat';

let cachedRepo: IChatRepository | null = null;
let lastCheckTime = 0;
let fallbackReason = '';
const CHECK_INTERVAL_MS = 30000; // 30s cache for connection checks

function isValidUrl(url: string | undefined): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export async function getChatRepository(): Promise<IChatRepository> {
  const now = Date.now();
  if (cachedRepo && now - lastCheckTime < CHECK_INTERVAL_MS) {
    return cachedRepo;
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey || !isValidUrl(supabaseUrl)) {
    fallbackReason = !supabaseUrl || !supabaseKey
      ? 'Supabase credentials missing in environment variables'
      : 'Invalid NEXT_PUBLIC_SUPABASE_URL format';
    cachedRepo = new LocalChatRepository();
    lastCheckTime = now;
    return cachedRepo;
  }

  try {
    const repo = new SupabaseChatRepository(supabaseUrl, supabaseKey);
    // Quick test query
    await repo.getConversations();
    cachedRepo = repo;
    fallbackReason = '';
    lastCheckTime = now;
    return cachedRepo;
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.warn(`[Storage Warning] Supabase unreachable or table not initialized. Falling back to local storage: ${message}`);
    fallbackReason = `Supabase error: ${message}`;
    cachedRepo = new LocalChatRepository();
    lastCheckTime = now;
    return cachedRepo;
  }
}

export async function getSystemStatus(): Promise<SystemStatus> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const geminiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY || process.env.GEMINI_API_KEY;

  const repo = await getChatRepository();

  return {
    storageMode: repo.mode,
    supabaseConnected: repo.mode === 'supabase',
    geminiConfigured: Boolean(geminiKey && geminiKey.trim().length > 5),
    fallbackReason: repo.mode === 'local' ? fallbackReason : undefined,
    details: {
      supabaseUrl: supabaseUrl ? supabaseUrl.replace(/(https?:\/\/)([^@]+@)?/, '$1') : undefined,
      hasAnonKey: Boolean(anonKey),
      hasServiceKey: Boolean(serviceKey),
      localDbPath: '.data/local_db.json',
    },
  };
}
