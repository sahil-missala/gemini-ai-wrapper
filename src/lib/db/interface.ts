import { Conversation, Message, MessageInput, StorageMode } from '@/types/chat';

export interface IChatRepository {
  readonly mode: StorageMode;

  getConversations(userId?: string): Promise<Conversation[]>;
  getConversation(id: string, userId?: string): Promise<Conversation | null>;
  createConversation(title?: string, model?: string, systemPrompt?: string, userId?: string): Promise<Conversation>;
  renameConversation(id: string, title: string, userId?: string): Promise<Conversation | null>;
  deleteConversation(id: string, userId?: string): Promise<boolean>;

  getMessages(conversationId: string): Promise<Message[]>;
  saveMessage(message: MessageInput): Promise<Message>;
  deleteMessages(conversationId: string): Promise<boolean>;
}
