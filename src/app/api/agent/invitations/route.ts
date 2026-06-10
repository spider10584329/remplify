import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { listInvitationsForAgent } from '@/lib/job-invitation-service';

export async function GET(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const invitations = await listInvitationsForAgent(agentId);
    return NextResponse.json({ success: true, invitations });
  } catch (error) {
    console.error('GET agent invitations error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load invitations' },
      { status: 500 }
    );
  }
}
