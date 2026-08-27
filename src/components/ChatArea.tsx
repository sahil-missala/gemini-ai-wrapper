'use client';

import React, { useRef, useEffect } from 'react';
import {
  Sparkles,
  PanelLeft,
  Sliders,
  Code2,
  Cpu,
  Terminal,
  Zap,
} from 'lucide-react';
import { Message, Conversation, SystemStatus, ChatSettings, AVAILABLE_MODELS } from '@/types/chat';
import { ChatMessage } from './ChatMessage';
import { ChatInput } from './ChatInput';
import { StatusBadge } from './StatusBadge';
import { UserMenu } from './auth/UserMenu';
import { ThemeToggle } from './ThemeToggle';

interface ChatAreaProps {
  messages: Message[];
  activeConversation: Conversation | null;
  input: string;
  setInput: (val: string) => void;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  onStop: () => void;
  settings: ChatSettings;
  onSelectModel: (model: string) => void;
  onOpenSettings: () => void;
  onToggleSidebar: () => void;
  status: SystemStatus | null;
  onSelectStarterPrompt: (prompt: string) => void;
  onOpenAuth: () => void;
}

const STARTER_PROMPTS = [
  {
    icon: Code2,
    title: 'Code Generation',
    prompt: 'Write a TypeScript function to implement a generic debounce utility with cancel and flush methods.',
  },
  {
    icon: Cpu,
    title: 'Architecture & System Design',
    prompt: 'Explain the Repository Pattern in modern web development and how it enables seamless database fallbacks.',
  },
  {
    icon: Zap,
    title: 'Explain Complex Topics',
    prompt: 'Explain how token streaming works in LLMs and Vercel AI SDK using simple analogies.',
  },
  {
    icon: Terminal,
    title: 'SQL & Database Design',
    prompt: 'Write a Supabase PostgreSQL schema with RLS policies for a multi-tenant chat application.',
  },
];

export function ChatArea({
  messages,
  activeConversation,
  input,
  setInput,
  onSubmit,
  isLoading,
  onStop,
  settings,
  onSelectModel,
  onOpenSettings,
  onToggleSidebar,
  status,
  onSelectStarterPrompt,
  onOpenAuth,
}: ChatAreaProps) {
  const scrollEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading]);

  const currentModel = AVAILABLE_MODELS.find((m) => m.id === settings.model) || AVAILABLE_MODELS[0];

  return (
    <div className="flex-1 flex flex-col h-screen bg-white dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 overflow-hidden transition-colors">
      {/* Top Navigation Bar */}
      <header className="h-14 border-b border-neutral-200 dark:border-neutral-800/80 px-4 flex items-center justify-between shrink-0 bg-white/80 dark:bg-neutral-950/80 backdrop-blur-md z-10">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onToggleSidebar}
            className="p-2 rounded-xl text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            title="Toggle Sidebar"
          >
            <PanelLeft className="w-4 h-4" />
          </button>

          <div>
            <h2 className="text-xs md:text-sm font-medium text-neutral-900 dark:text-white max-w-[200px] md:max-w-md truncate">
              {activeConversation ? activeConversation.title : 'New Chat'}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Storage Mode Badge */}
          <StatusBadge status={status} />

          {/* Model Pill */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-100 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 text-neutral-700 dark:text-neutral-300 hover:border-neutral-300 dark:hover:border-neutral-700 transition"
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>{currentModel.name}</span>
          </button>

          {/* Theme Switcher Toggle */}
          <ThemeToggle variant="dropdown" />

          {/* Settings Trigger */}
          <button
            type="button"
            onClick={onOpenSettings}
            className="p-2 rounded-xl text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
            title="Settings"
          >
            <Sliders className="w-4 h-4" />
          </button>

          {/* User Account Menu */}
          <UserMenu onOpenAuth={onOpenAuth} status={status} />
        </div>
      </header>

      {/* Messages Scroll Area */}
      <main className="flex-1 overflow-y-auto overflow-x-hidden">
        {messages.length === 0 ? (
          <div className="max-w-3xl mx-auto px-4 py-12 md:py-20 flex flex-col items-center justify-center min-h-full text-center">
            {/* Hero Badge */}
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 flex items-center justify-center text-white shadow-xl shadow-purple-500/20 mb-4 animate-bounce-slow">
              <Sparkles className="w-6 h-6" />
            </div>

            <h1 className="text-xl md:text-2xl font-bold text-neutral-900 dark:text-white tracking-tight">
              Gemini AI Chat Studio
            </h1>
            <p className="text-neutral-500 dark:text-neutral-400 text-xs md:text-sm max-w-md mt-1.5 mb-8">
              Powered by Google Gemini with dual Supabase Cloud &amp; Local storage authentication.
            </p>

            {/* Quick Starters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-2xl text-left">
              {STARTER_PROMPTS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onSelectStarterPrompt(item.prompt)}
                    className="group p-3.5 rounded-2xl bg-neutral-50 dark:bg-neutral-900/60 border border-neutral-200 dark:border-neutral-800/80 hover:border-neutral-300 dark:hover:border-neutral-700 hover:bg-neutral-100/80 dark:hover:bg-neutral-900 transition-all duration-200 text-left flex flex-col justify-between"
                  >
                    <div className="flex items-center gap-2 mb-1.5 text-neutral-800 dark:text-neutral-300 group-hover:text-blue-600 dark:group-hover:text-white transition">
                      <Icon className="w-4 h-4 text-amber-500" />
                      <span className="font-semibold text-xs">{item.title}</span>
                    </div>
                    <p className="text-neutral-600 dark:text-neutral-400 text-xs line-clamp-2 leading-relaxed">
                      {item.prompt}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-transparent">
            {messages.map((m, idx) => (
              <ChatMessage
                key={m.id || idx}
                message={m}
                isLatest={idx === messages.length - 1}
              />
            ))}

            {/* Streaming Indicator */}
            {isLoading && (
              <div className="py-5 px-4 md:px-6 bg-neutral-50 dark:bg-neutral-900/40 border-y border-neutral-200 dark:border-neutral-800/40">
                <div className="max-w-3xl mx-auto flex items-start gap-4">
                  <div className="shrink-0 w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 flex items-center justify-center text-white text-sm font-semibold shadow-purple-500/10">
                    <Sparkles className="w-4 h-4 animate-spin" />
                  </div>
                  <div className="flex items-center gap-2 text-xs text-neutral-500 dark:text-neutral-400 pt-2">
                    <span className="inline-block w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                    <span>Gemini is generating response...</span>
                  </div>
                </div>
              </div>
            )}
            <div ref={scrollEndRef} className="h-4" />
          </div>
        )}
      </main>

      {/* Input Section */}
      <footer className="shrink-0 bg-gradient-to-t from-white dark:from-neutral-950 via-white/90 dark:via-neutral-950/90 to-transparent pt-2">
        <ChatInput
          input={input}
          setInput={setInput}
          onSubmit={onSubmit}
          isLoading={isLoading}
          onStop={onStop}
          selectedModel={settings.model}
          onSelectModel={onSelectModel}
        />
      </footer>
    </div>
  );
}
