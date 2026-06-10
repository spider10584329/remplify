import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { markNotificationRead } from '@/lib/notification-service';

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const notificationId = Number.parseInt(id, 10);
  if (Number.isNaN(notificationId)) {
    return NextResponse.json({ success: false, message: 'Invalid id' }, { status: 400 });
  }

  try {
    const row = await markNotificationRead(agentId, notificationId);
    if (!row) {
      return NextResponse.json({ success: false, message: 'Not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('PATCH agent notification error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update notification' },
      { status: 500 }
    );
  }
}
