import { NextRequest } from 'next/server';
import { streamText } from 'ai';
import { getGeminiModel, isGeminiConfigured } from '@/lib/gemini';
import { getChatRepository } from '@/lib/db/factory';
import { getCurrentUser } from '@/lib/auth/get-user';
import crypto from 'crypto';

export const dynamic = 'force-dynamic';
export const maxDuration = 60; // Allow long reasoning responses

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const {
      messages = [],
      conversationId: incomingConvId,
      model = 'gemini-1.5-flash',
      systemPrompt,
      temperature = 0.7,
    } = await req.json();

    const repo = await getChatRepository();
    let conversationId = incomingConvId;

    // 1. Ensure conversation exists
    if (!conversationId) {
      const firstUserMsg = messages.find((m: { role: string; content: string }) => m.role === 'user');
      let title = 'New Conversation';
      if (firstUserMsg && typeof firstUserMsg.content === 'string') {
        title = firstUserMsg.content.slice(0, 45).trim() || 'New Conversation';
        if (firstUserMsg.content.length > 45) title += '...';
      }
      const newConv = await repo.createConversation(title, model, systemPrompt, user?.id);
      conversationId = newConv.id;
    }

    // 2. Persist the latest user message
    const lastUserMessage = messages[messages.length - 1];
    if (lastUserMessage && lastUserMessage.role === 'user') {
      await repo.saveMessage({
        id: lastUserMessage.id || crypto.randomUUID(),
        conversation_id: conversationId,
        role: 'user',
        content: typeof lastUserMessage.content === 'string' ? lastUserMessage.content : JSON.stringify(lastUserMessage.content),
      });
    }

    // Format conversation history for Gemini
    const formattedMessages = messages.map((m: { role: string; content: string }) => ({
      role: (m.role === 'user' ? 'user' : 'assistant') as 'user' | 'assistant',
      content: typeof m.content === 'string' ? m.content : JSON.stringify(m.content),
    }));

    // 3. Handle Gemini API vs Demo Mock Mode
    if (isGeminiConfigured()) {
      const geminiModel = getGeminiModel(model);
      if (geminiModel) {
        const result = streamText({
          model: geminiModel,
          system: systemPrompt || 'You are a helpful, expert AI assistant powered by Google Gemini. Format your responses with clean Markdown and include code block syntax highlighting when helpful.',
          messages: formattedMessages,
          temperature: Number(temperature) || 0.7,
          async onFinish({ text }) {
            try {
              await repo.saveMessage({
                id: crypto.randomUUID(),
                conversation_id: conversationId,
                role: 'assistant',
                content: text,
              });
            } catch (err) {
              console.error('Failed to persist assistant message to repository:', err);
            }
          },
        });

        return result.toTextStreamResponse({
          headers: {
            'x-conversation-id': conversationId,
            'x-storage-mode': repo.mode,
          },
        });
      }
    }

    // Fallback Mock Stream if no Gemini key is provided
    const demoResponse = `### ✨ Gemini Demo Mode Active

No \`GOOGLE_GENERATIVE_AI_API_KEY\` was detected in your environment.

Here is what is already fully working in your application:
- 🟢 **Storage Fallback System**: Connected to **${repo.mode.toUpperCase()}** storage.
- 👤 **User Authentication**: Logged in as **${user ? user.name : 'Guest User'}** (${user ? user.email : 'Local Session'}).
- ⚡ **Real-Time Streaming**: Real-time markdown parsing, syntax highlighting, and smooth auto-scroll.
- 📁 **Multi-Session Management**: Conversations are saved and persisted automatically to \`${repo.mode === 'supabase' ? 'Supabase Cloud' : '.data/local_db.json'}\`.

#### 🔑 How to enable Live Gemini API:
1. Create a free API key at [Google AI Studio](https://aistudio.google.com/).
2. Open \`.env.local\` in your project root and add:
\`\`\`env
GOOGLE_GENERATIVE_AI_API_KEY="your-gemini-api-key-here"
\`\`\`
3. Restart the server or continue testing features right now!`;

    // Stream the demo response smoothly as raw text stream
    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const chunks = demoResponse.split(/(?<=\s|\\n)/);
        for (const chunk of chunks) {
          controller.enqueue(encoder.encode(chunk));
          await new Promise((resolve) => setTimeout(resolve, 20));
        }

        try {
          await repo.saveMessage({
            id: crypto.randomUUID(),
            conversation_id: conversationId,
            role: 'assistant',
            content: demoResponse,
          });
        } catch (err) {
          console.error('Failed to persist mock assistant message:', err);
        }

        controller.close();
      },
    });

    return new Response(stream, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'x-conversation-id': conversationId,
        'x-storage-mode': repo.mode,
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.error('Error in /api/chat:', message);
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
