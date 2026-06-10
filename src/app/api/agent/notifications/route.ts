import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import {
  countUnreadNotifications,
  listNotificationsForAgent,
} from '@/lib/notification-service';

export async function GET(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const unreadOnly = request.nextUrl.searchParams.get('unread') === '1';

  try {
    const [notifications, unreadCount] = await Promise.all([
      listNotificationsForAgent(agentId, unreadOnly),
      countUnreadNotifications(agentId),
    ]);
    return NextResponse.json({ success: true, notifications, unreadCount });
  } catch (error) {
    console.error('GET agent notifications error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load notifications' },
      { status: 500 }
    );
  }
}
