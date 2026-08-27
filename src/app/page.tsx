'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Conversation, Message, SystemStatus, ChatSettings } from '@/types/chat';
import { ChatSidebar } from '@/components/ChatSidebar';
import { ChatArea } from '@/components/ChatArea';
import { SettingsModal } from '@/components/SettingsModal';
import { useAuth } from '@/context/AuthContext';
import { AuthModal } from '@/components/auth/AuthModal';

export default function Home() {
  const { user } = useAuth();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);

  const [settings, setSettings] = useState<ChatSettings>({
    model: 'gemini-2.5-flash',
    systemPrompt: 'You are a helpful, expert AI assistant powered by Google Gemini.',
    temperature: 0.7,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  // 1. Fetch system status
  const fetchStatus = useCallback(async () => {
    try {
      const res = await fetch('/api/system/status');
      if (res.ok) {
        const data = await res.json();
        setStatus(data);
      }
    } catch (err) {
      console.error('Failed to fetch system status:', err);
    }
  }, []);

  // 2. Fetch conversations (refetched when user changes)
  const fetchConversations = useCallback(async () => {
    try {
      const res = await fetch('/api/conversations');
      if (res.ok) {
        const data = await res.json();
        setConversations(data.conversations || []);
      }
    } catch (err) {
      console.error('Failed to fetch conversations:', err);
    }
  }, []);

  // 3. Load messages for active conversation
  const loadConversationMessages = useCallback(async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`);
      if (res.ok) {
        const data = await res.json();
        setMessages(data.messages || []);
        if (data.conversation?.model) {
          setSettings((prev) => ({ ...prev, model: data.conversation.model }));
        }
      }
    } catch (err) {
      console.error(`Failed to load messages for conversation ${id}:`, err);
    }
  }, []);

  useEffect(() => {
    fetchStatus();
  }, [fetchStatus]);

  useEffect(() => {
    fetchConversations();
    // Reset active chat if user switches
    setActiveConversationId(null);
    setMessages([]);
  }, [user, fetchConversations]);

  useEffect(() => {
    if (activeConversationId) {
      loadConversationMessages(activeConversationId);
    } else {
      setMessages([]);
    }
  }, [activeConversationId, loadConversationMessages]);

  // Handle New Chat
  const handleNewChat = () => {
    setActiveConversationId(null);
    setMessages([]);
    setInput('');
  };

  // Handle Select Conversation
  const handleSelectConversation = (id: string) => {
    if (isLoading) {
      abortControllerRef.current?.abort();
      setIsLoading(false);
    }
    setActiveConversationId(id);
  };

  // Handle Delete Conversation
  const handleDeleteConversation = async (id: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, { method: 'DELETE' });
      if (res.ok) {
        setConversations((prev) => prev.filter((c) => c.id !== id));
        if (activeConversationId === id) {
          handleNewChat();
        }
      }
    } catch (err) {
      console.error('Failed to delete conversation:', err);
    }
  };

  // Handle Rename Conversation
  const handleRenameConversation = async (id: string, newTitle: string) => {
    try {
      const res = await fetch(`/api/conversations/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: newTitle }),
      });
      if (res.ok) {
        const data = await res.json();
        setConversations((prev) =>
          prev.map((c) => (c.id === id ? { ...c, title: data.conversation.title } : c))
        );
      }
    } catch (err) {
      console.error('Failed to rename conversation:', err);
    }
  };

  // Handle Send Message & Streaming Response
  const handleSubmit = async (e?: React.FormEvent, customPrompt?: string) => {
    if (e) e.preventDefault();
    const promptToSend = customPrompt || input;
    if (!promptToSend.trim() || isLoading) return;

    const userMessage: Message = {
      id: crypto.randomUUID(),
      conversation_id: activeConversationId || '',
      role: 'user',
      content: promptToSend.trim(),
      created_at: new Date().toISOString(),
    };

    const newMessagesList = [...messages, userMessage];
    setMessages(newMessagesList);
    setInput('');
    setIsLoading(true);

    const abortController = new AbortController();
    abortControllerRef.current = abortController;

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: newMessagesList,
          conversationId: activeConversationId,
          model: settings.model,
          systemPrompt: settings.systemPrompt,
          temperature: settings.temperature,
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        throw new Error(`Chat API error: ${response.statusText}`);
      }

      // Update conversation ID if newly created
      const returnedConvId = response.headers.get('x-conversation-id');
      if (returnedConvId && returnedConvId !== activeConversationId) {
        setActiveConversationId(returnedConvId);
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('No readable stream available');

      const decoder = new TextDecoder();
      let assistantText = '';
      const assistantMessageId = crypto.randomUUID();

      // Placeholder message
      const assistantPlaceholder: Message = {
        id: assistantMessageId,
        conversation_id: returnedConvId || activeConversationId || '',
        role: 'assistant',
        content: '',
        created_at: new Date().toISOString(),
      };
      setMessages([...newMessagesList, assistantPlaceholder]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        assistantText += chunk;

        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMessageId ? { ...m, content: assistantText } : m
          )
        );
      }

      // Refresh conversations list to update titles & order
      fetchConversations();
    } catch (err: unknown) {
      if ((err as Error).name !== 'AbortError') {
        console.error('Streaming error:', err);
        setMessages((prev) => [
          ...prev,
          {
            id: crypto.randomUUID(),
            conversation_id: activeConversationId || '',
            role: 'assistant',
            content: `⚠️ **Error generating response:** ${err instanceof Error ? err.message : String(err)}`,
            created_at: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleStop = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  };

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || null;

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-neutral-950 text-neutral-100 font-sans antialiased">
      {/* Sidebar */}
      <ChatSidebar
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={handleSelectConversation}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onRenameConversation={handleRenameConversation}
        status={status}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenAuth={() => setIsAuthModalOpen(true)}
        isOpen={isSidebarOpen}
        onToggleOpen={() => setIsSidebarOpen(!isSidebarOpen)}
      />

      {/* Main Chat Area */}
      <ChatArea
        messages={messages}
        activeConversation={activeConversation}
        input={input}
        setInput={setInput}
        onSubmit={handleSubmit}
        isLoading={isLoading}
        onStop={handleStop}
        settings={settings}
        onSelectModel={(model) => setSettings((prev) => ({ ...prev, model }))}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onToggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        status={status}
        onSelectStarterPrompt={(prompt) => {
          setInput(prompt);
          handleSubmit(undefined, prompt);
        }}
        onOpenAuth={() => setIsAuthModalOpen(true)}
      />

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={(newSettings) => setSettings(newSettings)}
      />

      {/* Auth Modal (Sign In / Sign Up / Guest) */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        status={status}
      />
    </div>
  );
}
