'use client';

import React, { useState } from 'react';
import { Database, HardDrive, AlertTriangle, Sparkles, CheckCircle2, XCircle, ChevronRight, X } from 'lucide-react';
import { SystemStatus } from '@/types/chat';

interface StatusBadgeProps {
  status: SystemStatus | null;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const [showModal, setShowModal] = useState(false);

  if (!status) return null;

  const isSupabase = status.storageMode === 'supabase';

  return (
    <>
      <button
        type="button"
        onClick={() => setShowModal(true)}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border transition-all hover:scale-105 cursor-pointer ${
          isSupabase
            ? 'bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border-emerald-300 dark:border-emerald-500/30 hover:bg-emerald-100 dark:hover:bg-emerald-500/20'
            : 'bg-amber-50 dark:bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-500/30 hover:bg-amber-100 dark:hover:bg-amber-500/20'
        }`}
        title="Click to view storage & AI connection status"
      >
        <span className="relative flex h-2 w-2">
          <span
            className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
              isSupabase ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <span
            className={`relative inline-flex rounded-full h-2 w-2 ${
              isSupabase ? 'bg-emerald-500' : 'bg-amber-500'
            }`}
          />
        </span>
        {isSupabase ? (
          <>
            <Database className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
            <span className="hidden sm:inline">Supabase Cloud</span>
            <span className="sm:hidden">Cloud</span>
          </>
        ) : (
          <>
            <HardDrive className="w-3 h-3 text-amber-600 dark:text-amber-400" />
            <span className="hidden sm:inline">Local Storage</span>
            <span className="sm:hidden">Local</span>
          </>
        )}
      </button>

      {/* Diagnostics Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-xs p-4 animate-fade-in">
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden text-neutral-900 dark:text-neutral-200">
            <div className="flex items-center justify-between px-6 py-4 border-b border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <div
                  className={`p-2 rounded-xl ${
                    isSupabase
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                      : 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400'
                  }`}
                >
                  {isSupabase ? <Database className="w-5 h-5" /> : <HardDrive className="w-5 h-5" />}
                </div>
                <div>
                  <h3 className="font-semibold text-neutral-900 dark:text-white text-sm">System Diagnostics</h3>
                  <p className="text-xs text-neutral-500 dark:text-neutral-400">Database fallback & AI engine status</p>
                </div>
              </div>
              <button
                onClick={() => setShowModal(false)}
                className="p-1.5 rounded-lg text-neutral-400 hover:text-neutral-800 dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800 transition"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* Storage Mode */}
              <div className="p-3 rounded-2xl bg-neutral-50 dark:bg-neutral-950 border border-neutral-200 dark:border-neutral-800 flex items-start justify-between">
                <div>
                  <p className="font-semibold text-neutral-900 dark:text-white">Active Database Adapter</p>
                  <p className="text-neutral-500 dark:text-neutral-400 text-[11px] mt-0.5">
                    {isSupabase
                      ? 'Using Supabase PostgreSQL with real-time sync'
                      : 'Using isolated local file storage (.data/local_db.json)'}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded-md font-semibold text-[11px] uppercase tracking-wider ${
                    isSupabase
                      ? 'bg-emerald-50 dark:bg-emerald-500/20 text-emerald-700 dark:text-emerald-400'
                      : 'bg-amber-50 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'
                  }`}
                >
                  {status.storageMode}
                </span>
              </div>

              {/* Status details checklist */}
              <div className="space-y-2">
                <div className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition">
                  <div className="flex items-center gap-2">
                    <Database className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                    <span>Supabase Connection</span>
                  </div>
                  {status.supabaseConnected ? (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Connected
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-neutral-400 dark:text-neutral-500 font-medium">
                      <XCircle className="w-3.5 h-3.5" /> Offline (Fallback Active)
                    </span>
                  )}
                </div>

                <div className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-800/50 transition">
                  <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
                    <span>Gemini API Key</span>
                  </div>
                  {status.geminiConfigured ? (
                    <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-medium">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Configured
                    </span>
                  ) : (
                    <span className="flex items-center gap-1 text-amber-600 dark:text-amber-400 font-medium">
                      <AlertTriangle className="w-3.5 h-3.5" /> Demo Mock Mode
                    </span>
                  )}
                </div>
              </div>

              {/* Fallback explanation if local */}
              {!isSupabase && status.fallbackReason && (
                <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/30 text-amber-800 dark:text-amber-300">
                  <div className="flex items-center gap-1.5 font-semibold mb-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Why Local Mode is Active:</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300/90">
                    {status.fallbackReason}
                  </p>
                </div>
              )}
            </div>

            <div className="px-6 py-3 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-950 flex justify-end">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-1.5 rounded-xl bg-neutral-200 dark:bg-neutral-800 hover:bg-neutral-300 dark:hover:bg-neutral-700 text-neutral-800 dark:text-white font-medium transition text-xs"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
