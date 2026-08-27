# 🚀 Gemini AI Studio (AI Wrapper with Dual Auth & Supabase/Local Fallback)

A modern, production-grade AI Chat Wrapper application built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS**, **Google Gemini API**, and a zero-downtime **Dual-Storage & Dual-Auth Architecture** (Supabase Cloud + Local Fallback).

---

## ✨ Key Features

- 🔐 **Dual-Mode Authentication System**:
  - **Supabase Cloud Auth**: Live authentication with email/password and user isolation when Supabase is configured.
  - **Local Offline Auth**: Zero-configuration local user accounts stored securely in `.data/local_db.json` with PBKDF2 salt-hashed passwords.
  - **One-Click Guest Mode**: Instant guest session for immediate testing with zero setup.
  - **Multi-User Isolation**: Chats and history are strictly isolated per authenticated user.
- ⚡ **Google Gemini AI Integration**:
  - Supports `gemini-1.5-flash`, `gemini-1.5-pro`, and `gemini-2.0-flash`.
  - Token-by-token real-time streaming.
  - Interactive temperature & system prompt/persona customization.
  - Built-in Mock/Demo mode if no API key is provided so you can test UI & storage immediately.
- 🛡️ **Zero-Downtime Dual Storage Adapter**:
  - **Primary**: Supabase (PostgreSQL) for cloud multi-device sync with Row Level Security (RLS).
  - **Automatic Fallback**: Local JSON/SQLite storage (`.data/local_db.json`) if Supabase is offline or credentials are missing.
  - Storage diagnostics modal with live connection badges.
- 🎨 **Modern Chat UX**:
  - Multi-session chat management (create, search, rename, delete).
  - Markdown rendering with code syntax blocks & one-click copy buttons.
  - User profile menu with quick switch/sign out actions.
  - Quick starter prompt cards.
  - Stop generation & auto-scroll support.

---

## 🛠️ Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment (`.env.local`)
Create or edit `.env.local`:
```env
# 1. Google Gemini Key (Get free at https://aistudio.google.com/)
GOOGLE_GENERATIVE_AI_API_KEY="your-gemini-api-key"

# 2. Supabase Credentials (Optional - app will run in Local Fallback mode if omitted)
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"
SUPABASE_SERVICE_ROLE_KEY="your-service-role-key"
```

### 3. (Optional) Run Supabase Migration
If using Supabase, copy the contents of `supabase/migrations/init.sql` into the Supabase SQL Editor and execute it to set up tables and user-scoped RLS policies.

### 4. Start Development Server
```bash
npm run dev
```

Visit **http://localhost:3000** in your browser.

---

## 📁 Project Structure

```
├── .data/                  # Local fallback database directory
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── auth/              # Dual-mode auth endpoints (signup, signin, guest, me, signout)
│   │   │   ├── chat/              # Gemini AI streaming endpoint (user scoped)
│   │   │   ├── conversations/     # Chat history REST endpoints (user scoped)
│   │   │   └── system/status/     # Diagnostics & connection check
│   │   ├── globals.css            # Dark mode styles & animations
│   │   ├── layout.tsx             # Root layout with fonts
│   │   └── page.tsx               # Main chat application page
│   ├── components/
│   │   ├── auth/
│   │   │   ├── AuthModal.tsx      # Sign In / Sign Up / Guest modal
│   │   │   └── UserMenu.tsx       # User profile dropdown & sign out
│   │   ├── ChatArea.tsx           # Main conversation pane
│   │   ├── ChatInput.tsx          # Auto-resizing prompt input & model selector
│   │   ├── ChatMessage.tsx        # Markdown & syntax-highlighted bubble
│   │   ├── ChatSidebar.tsx        # Sessions list, search, rename & delete
│   │   ├── SettingsModal.tsx      # System prompt & temperature controls
│   │   └── StatusBadge.tsx        # Storage diagnostics badge & popup
│   ├── context/
│   │   └── AuthContext.tsx        # React Auth Context (useAuth hook)
│   ├── lib/
│   │   ├── auth/
│   │   │   ├── crypto.ts          # PBKDF2 password hashing & token verification
│   │   │   ├── get-user.ts        # Server-side user session resolver
│   │   │   └── service.ts         # Unified AuthService (Supabase + Local)
│   │   ├── db/
│   │   │   ├── factory.ts         # Storage adapter detector & fallback router
│   │   │   ├── interface.ts       # IChatRepository interface with user scoping
│   │   │   ├── local-repo.ts      # Local file-based repository
│   │   │   └── supabase-repo.ts   # Supabase client repository
│   │   ├── gemini.ts              # Google Gemini model wrapper
│   │   └── utils.ts               # UI helpers & date formatting
│   └── types/
│       ├── auth.ts                # AuthUser & Session models
│       └── chat.ts                # Shared TypeScript models
└── supabase/
    └── migrations/
        └── init.sql               # Supabase database schema & user-scoped RLS policies
```
