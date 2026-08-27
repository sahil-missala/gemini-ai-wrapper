'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Copy, Check, Sparkles, User } from 'lucide-react';
import { Message } from '@/types/chat';
import { formatDate } from '@/lib/utils';

interface ChatMessageProps {
  message: Message;
  isLatest?: boolean;
}

export function ChatMessage({ message }: ChatMessageProps) {
  const isUser = message.role === 'user';
  const [copiedCodeId, setCopiedCodeId] = useState<string | null>(null);
  const [copiedMessage, setCopiedMessage] = useState(false);

  const copyToClipboard = (text: string, id?: string) => {
    navigator.clipboard.writeText(text);
    if (id) {
      setCopiedCodeId(id);
      setTimeout(() => setCopiedCodeId(null), 2000);
    } else {
      setCopiedMessage(true);
      setTimeout(() => setCopiedMessage(false), 2000);
    }
  };

  return (
    <div
      className={`group w-full py-5 px-4 md:px-6 transition-colors duration-150 ${
        isUser ? 'bg-transparent' : 'bg-neutral-50/70 dark:bg-neutral-900/40 border-y border-neutral-200/60 dark:border-neutral-800/40'
      }`}
    >
      <div className="max-w-3xl mx-auto flex items-start gap-4">
        {/* Avatar */}
        <div
          className={`shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm font-semibold shadow-xs ${
            isUser
              ? 'bg-gradient-to-tr from-blue-600 to-indigo-500 text-white'
              : 'bg-gradient-to-tr from-amber-500 via-rose-500 to-purple-600 text-white shadow-purple-500/10'
          }`}
        >
          {isUser ? <User className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
        </div>

        {/* Content Container */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              {isUser ? 'You' : 'Gemini AI'}
            </span>
            <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
              <button
                type="button"
                onClick={() => copyToClipboard(message.content)}
                className="text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-300 text-xs flex items-center gap-1 p-1 rounded hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
                title="Copy full message"
              >
                {copiedMessage ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-emerald-500 text-xs">Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span className="text-xs">Copy</span>
                  </>
                )}
              </button>
              {message.created_at && (
                <span className="text-[11px] text-neutral-400 dark:text-neutral-500">
                  {formatDate(message.created_at)}
                </span>
              )}
            </div>
          </div>

          {/* Markdown Content */}
          <div className="prose dark:prose-invert max-w-none text-neutral-800 dark:text-neutral-200 text-[15px] leading-relaxed break-words">
            {isUser ? (
              <p className="whitespace-pre-wrap">{message.content}</p>
            ) : (
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                components={{
                  code({ className, children, ...props }) {
                    const match = /language-(\w+)/.exec(className || '');
                    const isInline = !match && !String(children).includes('\n');
                    const codeText = String(children).replace(/\n$/, '');
                    const blockId = Math.random().toString(36).substring(7);

                    if (isInline) {
                      return (
                        <code
                          className="bg-neutral-100 dark:bg-neutral-800/80 text-amber-700 dark:text-amber-300 px-1.5 py-0.5 rounded font-mono text-xs border border-neutral-200 dark:border-neutral-700/50"
                          {...props}
                        >
                          {children}
                        </code>
                      );
                    }

                    return (
                      <div className="my-4 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-neutral-900 text-neutral-100 font-mono text-xs shadow-xs">
                        <div className="flex items-center justify-between px-4 py-2 bg-neutral-950 border-b border-neutral-800 text-neutral-400">
                          <span className="font-sans text-xs uppercase tracking-wider font-semibold text-neutral-300">
                            {match ? match[1] : 'Code'}
                          </span>
                          <button
                            type="button"
                            onClick={() => copyToClipboard(codeText, blockId)}
                            className="flex items-center gap-1.5 hover:text-white transition text-xs text-neutral-300"
                          >
                            {copiedCodeId === blockId ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                                <span className="text-emerald-400">Copied!</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copy Code</span>
                              </>
                            )}
                          </button>
                        </div>
                        <pre className="p-4 overflow-x-auto text-neutral-100 bg-neutral-900">
                          <code>{children}</code>
                        </pre>
                      </div>
                    );
                  },
                  p({ children }) {
                    return <p className="mb-3 last:mb-0">{children}</p>;
                  },
                  ul({ children }) {
                    return <ul className="list-disc pl-5 mb-3 space-y-1">{children}</ul>;
                  },
                  ol({ children }) {
                    return <ol className="list-decimal pl-5 mb-3 space-y-1">{children}</ol>;
                  },
                  blockquote({ children }) {
                    return (
                      <blockquote className="border-l-4 border-amber-500/60 pl-4 py-1 italic bg-amber-500/5 rounded-r-lg my-3 text-neutral-700 dark:text-neutral-300">
                        {children}
                      </blockquote>
                    );
                  },
                  table({ children }) {
                    return (
                      <div className="overflow-x-auto my-4 border border-neutral-200 dark:border-neutral-800 rounded-xl">
                        <table className="min-w-full divide-y divide-neutral-200 dark:divide-neutral-800 text-left text-xs">
                          {children}
                        </table>
                      </div>
                    );
                  },
                  th({ children }) {
                    return (
                      <th className="px-4 py-2.5 bg-neutral-100 dark:bg-neutral-900 font-semibold text-neutral-800 dark:text-neutral-300">
                        {children}
                      </th>
                    );
                  },
                  td({ children }) {
                    return (
                      <td className="px-4 py-2.5 border-t border-neutral-200 dark:border-neutral-800/60 text-neutral-700 dark:text-neutral-300">
                        {children}
                      </td>
                    );
                  },
                }}
              >
                {message.content}
              </ReactMarkdown>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
