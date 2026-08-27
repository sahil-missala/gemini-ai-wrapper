# 🚀 Gemini AI Studio (Full-Stack AI Wrapper with Dual Auth & Supabase/Local Fallback)

A modern, production-grade AI Chat Wrapper application built with **Next.js 15 App Router**, **TypeScript**, **Tailwind CSS**, **Google Gemini API**, and a zero-downtime **Dual-Storage & Dual-Auth Architecture** (Supabase Cloud + Local Fallback).

---

## ✨ Key Features

- 🔐 **Dual-Mode Authentication System**:
  - **Supabase Cloud Auth**: Live authentication with email/password and user isolation when Supabase is configured.
  - **Local Offline Auth**: Zero-configuration local user accounts stored securely in `.data/local_db.json` with PBKDF2 salt-hashed passwords.
  - **One-Click Guest Mode**: Instant guest session for immediate testing with zero setup.
  - **Multi-User Isolation**: Chats and history are strictly isolated per authenticated user.
- ⚡ **Google Gemini AI Integration**:
  - Supports `gemini-2.5-flash`, `gemini-2.5-pro`, `gemini-3.6-flash`, and `gemini-2.5-flash-lite`.
  - Token-by-token real-time streaming.
  - Interactive temperature & system prompt/persona customization.
  - Built-in Mock/Demo mode if no API key is provided so you can test UI & storage immediately.
- 🛡️ **Zero-Downtime Dual Storage Adapter**:
  - **Primary**: Supabase (PostgreSQL) for cloud multi-device sync with Row Level Security (RLS).
  - **Automatic Fallback**: Local JSON storage (`.data/local_db.json`) if Supabase is offline or credentials are missing.
  - Storage diagnostics modal with live connection badges.
- 🎨 **Modern Dark / Light / System Theme UX**:
  - Dynamic theme switcher (Dark, Light, System auto-detect) with `next-themes`.
  - Multi-session chat management (create, search, rename, delete).
  - Markdown rendering with code syntax blocks & one-click copy buttons.
  - User profile menu with quick switch/sign out actions.

---

## ☁️ Deploy to Render (Frontend + Backend Together)

Next.js App Router runs both the frontend UI and backend API routes in a single unified Node.js process.

### Option A: Blueprints (1-Click Automated Setup)
1. Push this repository to your GitHub account.
2. Log in to **[dashboard.render.com](https://dashboard.render.com/)**.
3. Click **New +** → **Blueprint**.
4. Connect your `gemini-ai-wrapper` repository.
5. Render will automatically detect [`render.yaml`](./render.yaml) and configure the web service, build steps, and health checks.
6. Under **Environment Variables**, fill in your keys:
   - `GOOGLE_GENERATIVE_AI_API_KEY`: Your Gemini API key.
   - `NEXT_PUBLIC_SUPABASE_URL`: (Optional) Your Supabase project URL.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: (Optional) Your Supabase anon key.
   - `SUPABASE_SERVICE_ROLE_KEY`: (Optional) Your Supabase service role key.
   - `AUTH_SECRET`: (Auto-generated random string for session tokens).
7. Click **Apply** to deploy!

### Option B: Manual Web Service Setup on Render
1. Go to **Dashboard** → **New +** → **Web Service**.
2. Select your GitHub repository.
3. Configure the following settings:
   - **Name**: `gemini-ai-studio`
   - **Language / Runtime**: `Node`
   - **Build Command**: `npm install && npm run build`
   - **Start Command**: `npm run start`
   - **Health Check Path**: `/api/system/status`
4. Add your **Environment Variables** in the **Environment** tab:
   - `NODE_ENV`: `production`
   - `GOOGLE_GENERATIVE_AI_API_KEY`: `your-key-here`
   - `AUTH_SECRET`: `any-long-random-string`
   - *(Optional)* `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`
5. Click **Create Web Service**.

---

## 🛠️ Local Development Quick Start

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

# 3. Auth Secret
AUTH_SECRET="your-super-secret-random-key"
```

### 3. (Optional) Run Supabase Migration
If using Supabase, copy the contents of `supabase/migrations/init.sql` into the Supabase SQL Editor and execute it.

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
│   │   ├── globals.css            # Light & Dark mode theme styles
│   │   ├── layout.tsx             # Root layout with ThemeProvider & AuthProvider
│   │   └── page.tsx               # Main chat application page
│   ├── components/
│   │   ├── auth/
│   │   │   ├── AuthModal.tsx      # Sign In / Sign Up / Guest modal
│   │   │   └── UserMenu.tsx       # User profile dropdown & sign out
│   │   ├── ThemeProvider.tsx      # next-themes integration
│   │   ├── ThemeToggle.tsx        # Light / Dark / System theme switcher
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
├── render.yaml             # Render Blueprint specification file
├── Dockerfile              # Multi-stage production container
└── supabase/
    └── migrations/
        └── init.sql               # Supabase database schema & user-scoped RLS policies
```
