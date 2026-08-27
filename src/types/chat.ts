export type Role = 'user' | 'assistant' | 'system';

export interface Message {
  id: string;
  conversation_id: string;
  role: Role;
  content: string;
  created_at: string;
}

export interface MessageInput {
  id?: string;
  conversation_id: string;
  role: Role;
  content: string;
}

export interface Conversation {
  id: string;
  user_id?: string;
  title: string;
  model: string;
  system_prompt?: string;
  created_at: string;
  updated_at: string;
  message_count?: number;
}

export type StorageMode = 'supabase' | 'local';

export interface SystemStatus {
  storageMode: StorageMode;
  supabaseConnected: boolean;
  geminiConfigured: boolean;
  fallbackReason?: string;
  details?: {
    supabaseUrl?: string;
    hasAnonKey: boolean;
    hasServiceKey: boolean;
    localDbPath: string;
  };
}

export interface ChatSettings {
  model: string;
  systemPrompt?: string;
  temperature?: number;
}

export const AVAILABLE_MODELS = [
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    description: 'Fast, versatile, and state-of-the-art for conversational tasks',
    badge: 'Recommended',
  },
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    description: 'Advanced reasoning, complex problem solving, coding, and long context',
    badge: 'Pro Reasoning',
  },
  {
    id: 'gemini-3.6-flash',
    name: 'Gemini 3.6 Flash',
    description: 'Next-generation speed and precision for high-efficiency workflows',
    badge: 'Next-Gen',
  },
  {
    id: 'gemini-2.5-flash-lite',
    name: 'Gemini 2.5 Flash-Lite',
    description: 'Ultra-low latency lightweight model for instant responses',
    badge: 'Ultra Fast',
  },
] as const;

export type GeminiModelId = typeof AVAILABLE_MODELS[number]['id'];
