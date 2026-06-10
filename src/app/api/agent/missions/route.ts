import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { listUpcomingMissionsForAgent } from '@/lib/mission-service';

export async function GET(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const missions = await listUpcomingMissionsForAgent(agentId);
    return NextResponse.json({ success: true, missions });
  } catch (error) {
    console.error('GET agent missions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load missions' },
      { status: 500 }
    );
  }
}
