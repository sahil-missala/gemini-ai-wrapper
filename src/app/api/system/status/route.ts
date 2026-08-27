import { NextResponse } from 'next/server';
import { getSystemStatus } from '@/lib/db/factory';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const status = await getSystemStatus();
    return NextResponse.json({ success: true, ...status });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    return NextResponse.json(
      {
        success: false,
        storageMode: 'local',
        supabaseConnected: false,
        geminiConfigured: false,
        fallbackReason: `Status check failed: ${message}`,
      },
      { status: 500 }
    );
  }
}
