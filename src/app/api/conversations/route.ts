import { NextRequest, NextResponse } from 'next/server';
import { getChatRepository } from '@/lib/db/factory';
import { getCurrentUser } from '@/lib/auth/get-user';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const repo = await getChatRepository();
    const conversations = await repo.getConversations(user?.id);

    return NextResponse.json({
      success: true,
      storageMode: repo.mode,
      conversations,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser(req);
    const body = await req.json().catch(() => ({}));
    const { title = 'New Conversation', model = 'gemini-1.5-flash', systemPrompt } = body;

    const repo = await getChatRepository();
    const newConv = await repo.createConversation(title, model, systemPrompt, user?.id);

    return NextResponse.json({
      success: true,
      storageMode: repo.mode,
      conversation: newConv,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      { success: false, error: message },
      { status: 500 }
    );
  }
}
