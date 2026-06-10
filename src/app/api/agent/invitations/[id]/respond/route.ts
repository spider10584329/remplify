import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { listInvitationsForAgent, respondToInvitation } from '@/lib/job-invitation-service';

const respondSchema = z.object({
  action: z.enum(['accept', 'decline']),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const invitationId = Number.parseInt(id, 10);
  if (Number.isNaN(invitationId)) {
    return NextResponse.json({ success: false, message: 'Invalid invitation id' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { action } = respondSchema.parse(body);
    const result = await respondToInvitation(agentId, invitationId, action);

    if (!result) {
      return NextResponse.json(
        { success: false, message: 'Invitation not found or already handled' },
        { status: 404 }
      );
    }

    if ('error' in result && result.error === 'offer_closed') {
      return NextResponse.json(
        { success: false, message: 'This job opening is no longer available' },
        { status: 409 }
      );
    }

    const invitations = await listInvitationsForAgent(agentId);

    return NextResponse.json({
      success: true,
      message:
        result.action === 'accept'
          ? 'Invitation accepted. Your application appears in the manager review queue.'
          : 'Invitation declined',
      ...result,
      invitations,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST respond invitation error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to respond to invitation' },
      { status: 500 }
    );
  }
}
