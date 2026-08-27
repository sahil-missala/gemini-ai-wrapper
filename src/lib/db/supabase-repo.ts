import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { Conversation, Message, MessageInput, StorageMode } from '@/types/chat';
import { IChatRepository } from './interface';

function isValidUUID(id?: string): boolean {
  if (!id) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

export class SupabaseChatRepository implements IChatRepository {
  readonly mode: StorageMode = 'supabase';
  public supabase: SupabaseClient;

  constructor(url: string, key: string) {
    this.supabase = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });
  }

  async getConversations(userId?: string): Promise<Conversation[]> {
    let query = this.supabase
      .from('conversations')
      .select('*')
      .order('updated_at', { ascending: false });

    if (userId && isValidUUID(userId)) {
      query = query.or(`user_id.eq.${userId},user_id.is.null`);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Supabase getConversations error:', error);
      throw new Error(`Supabase query failed: ${error.message}`);
    }

    return (data || []).map((row) => ({
      id: row.id,
      user_id: row.user_id,
      title: row.title,
      model: row.model,
      system_prompt: row.system_prompt,
      created_at: row.created_at,
      updated_at: row.updated_at,
    }));
  }

  async getConversation(id: string, userId?: string): Promise<Conversation | null> {
    if (!isValidUUID(id)) return null;

    let query = this.supabase
      .from('conversations')
      .select('*')
      .eq('id', id);

    if (userId && isValidUUID(userId)) {
      query = query.or(`user_id.eq.${userId},user_id.is.null`);
    }

    const { data, error } = await query.single();

    if (error || !data) return null;

    return {
      id: data.id,
      user_id: data.user_id,
      title: data.title,
      model: data.model,
      system_prompt: data.system_prompt,
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  }

  async createConversation(
    title: string = 'New Conversation',
    model: string = 'gemini-2.5-flash',
    systemPrompt?: string,
    userId?: string
  ): Promise<Conversation> {
    const validUserUuid = userId && isValidUUID(userId) ? userId : null;

    const { data, error } = await this.supabase
      .from('conversations')
      .insert({
        title,
        model,
        system_prompt: systemPrompt,
        user_id: validUserUuid,
        updated_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error || !data) {
      console.error('Supabase createConversation error:', error);
      throw new Error(`Failed to create conversation in Supabase: ${error?.message}`);
    }

    return {
      id: data.id,
      user_id: data.user_id,
      title: data.title,
      model: data.model,
      system_prompt: data.system_prompt,
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  }

  async renameConversation(id: string, title: string, userId?: string): Promise<Conversation | null> {
    if (!isValidUUID(id)) return null;

    let query = this.supabase
      .from('conversations')
      .update({
        title,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id);

    if (userId && isValidUUID(userId)) {
      query = query.eq('user_id', userId);
    }

    const { data, error } = await query.select().single();

    if (error || !data) {
      console.error('Supabase renameConversation error:', error);
      return null;
    }

    return {
      id: data.id,
      user_id: data.user_id,
      title: data.title,
      model: data.model,
      system_prompt: data.system_prompt,
      created_at: data.created_at,
      updated_at: data.updated_at,
    };
  }

  async deleteConversation(id: string, userId?: string): Promise<boolean> {
    if (!isValidUUID(id)) return false;

    // Delete messages first if no CASCADE
    await this.supabase.from('messages').delete().eq('conversation_id', id);

    let query = this.supabase
      .from('conversations')
      .delete()
      .eq('id', id);

    if (userId && isValidUUID(userId)) {
      query = query.eq('user_id', userId);
    }

    const { error } = await query;

    if (error) {
      console.error('Supabase deleteConversation error:', error);
      return false;
    }
    return true;
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    if (!isValidUUID(conversationId)) return [];

    const { data, error } = await this.supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });

    if (error) {
      console.error('Supabase getMessages error:', error);
      throw new Error(`Failed to fetch messages from Supabase: ${error.message}`);
    }

    return (data || []).map((row) => ({
      id: row.id,
      conversation_id: row.conversation_id,
      role: row.role,
      content: row.content,
      created_at: row.created_at,
    }));
  }

  async saveMessage(input: MessageInput): Promise<Message> {
    if (!isValidUUID(input.conversation_id)) {
      throw new Error(`Invalid conversation UUID: ${input.conversation_id}`);
    }

    const messageId = input.id && isValidUUID(input.id) ? input.id : undefined;

    const { data, error } = await this.supabase
      .from('messages')
      .insert({
        ...(messageId ? { id: messageId } : {}),
        conversation_id: input.conversation_id,
        role: input.role,
        content: input.content,
      })
      .select()
      .single();

    if (error || !data) {
      console.error('Supabase saveMessage error:', error);
      throw new Error(`Failed to save message to Supabase: ${error?.message}`);
    }

    // Touch conversation updated_at
    await this.supabase
      .from('conversations')
      .update({ updated_at: new Date().toISOString() })
      .eq('id', input.conversation_id);

    return {
      id: data.id,
      conversation_id: data.conversation_id,
      role: data.role,
      content: data.content,
      created_at: data.created_at,
    };
  }

  async deleteMessages(conversationId: string): Promise<boolean> {
    if (!isValidUUID(conversationId)) return false;

    const { error } = await this.supabase
      .from('messages')
      .delete()
      .eq('conversation_id', conversationId);

    return !error;
  }
}
