import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { Conversation, Message, MessageInput, StorageMode } from '@/types/chat';
import { IChatRepository } from './interface';

export interface LocalUserRecord {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  isGuest: boolean;
  created_at: string;
}

export interface LocalDatabaseSchema {
  users: LocalUserRecord[];
  conversations: Conversation[];
  messages: Message[];
}

export class LocalChatRepository implements IChatRepository {
  readonly mode: StorageMode = 'local';
  private dataDir: string;
  private dbPath: string;

  constructor() {
    this.dataDir = path.join(process.cwd(), '.data');
    this.dbPath = path.join(this.dataDir, 'local_db.json');
    this.ensureInitialized();
  }

  private ensureInitialized() {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      if (!fs.existsSync(this.dbPath)) {
        const initialData: LocalDatabaseSchema = {
          users: [],
          conversations: [],
          messages: [],
        };
        fs.writeFileSync(this.dbPath, JSON.stringify(initialData, null, 2), 'utf-8');
      }
    } catch (err) {
      console.error('Failed to initialize local database directory:', err);
    }
  }

  readDb(): LocalDatabaseSchema {
    this.ensureInitialized();
    try {
      const data = fs.readFileSync(this.dbPath, 'utf-8');
      const parsed = JSON.parse(data);
      if (!parsed.users) parsed.users = [];
      if (!parsed.conversations) parsed.conversations = [];
      if (!parsed.messages) parsed.messages = [];
      return parsed as LocalDatabaseSchema;
    } catch (err) {
      console.error('Error reading local db file, resetting fallback:', err);
      return { users: [], conversations: [], messages: [] };
    }
  }

  writeDb(data: LocalDatabaseSchema): void {
    this.ensureInitialized();
    try {
      // Atomic write via temp file
      const tempPath = `${this.dbPath}.tmp.${Date.now()}`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf-8');
      fs.renameSync(tempPath, this.dbPath);
    } catch (err) {
      console.error('Error writing to local db file:', err);
      throw new Error('Failed to persist to local database');
    }
  }

  async getConversations(userId?: string): Promise<Conversation[]> {
    const db = this.readDb();
    let convs = db.conversations;
    if (userId) {
      convs = convs.filter((c) => c.user_id === userId || !c.user_id);
    }
    return convs.sort(
      (a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
    );
  }

  async getConversation(id: string, userId?: string): Promise<Conversation | null> {
    const db = this.readDb();
    const conv = db.conversations.find((c) => c.id === id);
    if (!conv) return null;
    if (userId && conv.user_id && conv.user_id !== userId) return null;
    return conv;
  }

  async createConversation(
    title: string = 'New Conversation',
    model: string = 'gemini-1.5-flash',
    systemPrompt?: string,
    userId?: string
  ): Promise<Conversation> {
    const db = this.readDb();
    const now = new Date().toISOString();
    const newConv: Conversation = {
      id: crypto.randomUUID(),
      user_id: userId,
      title,
      model,
      system_prompt: systemPrompt,
      created_at: now,
      updated_at: now,
    };
    db.conversations.unshift(newConv);
    this.writeDb(db);
    return newConv;
  }

  async renameConversation(id: string, title: string, userId?: string): Promise<Conversation | null> {
    const db = this.readDb();
    const convIndex = db.conversations.findIndex((c) => c.id === id);
    if (convIndex === -1) return null;
    if (userId && db.conversations[convIndex].user_id && db.conversations[convIndex].user_id !== userId) {
      return null;
    }

    db.conversations[convIndex].title = title;
    db.conversations[convIndex].updated_at = new Date().toISOString();
    this.writeDb(db);
    return db.conversations[convIndex];
  }

  async deleteConversation(id: string, userId?: string): Promise<boolean> {
    const db = this.readDb();
    const conv = db.conversations.find((c) => c.id === id);
    if (!conv) return false;
    if (userId && conv.user_id && conv.user_id !== userId) return false;

    const initialCount = db.conversations.length;
    db.conversations = db.conversations.filter((c) => c.id !== id);
    db.messages = db.messages.filter((m) => m.conversation_id !== id);

    if (db.conversations.length !== initialCount) {
      this.writeDb(db);
      return true;
    }
    return false;
  }

  async getMessages(conversationId: string): Promise<Message[]> {
    const db = this.readDb();
    return db.messages
      .filter((m) => m.conversation_id === conversationId)
      .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime());
  }

  async saveMessage(input: MessageInput): Promise<Message> {
    const db = this.readDb();
    const now = new Date().toISOString();
    const message: Message = {
      id: input.id || crypto.randomUUID(),
      conversation_id: input.conversation_id,
      role: input.role,
      content: input.content,
      created_at: now,
    };

    db.messages.push(message);

    // Update parent conversation updated_at
    const conv = db.conversations.find((c) => c.id === input.conversation_id);
    if (conv) {
      conv.updated_at = now;
    }

    this.writeDb(db);
    return message;
  }

  async deleteMessages(conversationId: string): Promise<boolean> {
    const db = this.readDb();
    db.messages = db.messages.filter((m) => m.conversation_id !== conversationId);
    this.writeDb(db);
    return true;
  }
}
