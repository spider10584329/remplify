import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { updateMissionStatusForAgent } from '@/lib/mission-service';

const bodySchema = z.object({
  status: z.enum(['accepted', 'declined']),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const missionId = Number.parseInt(id, 10);
  if (Number.isNaN(missionId)) {
    return NextResponse.json({ success: false, message: 'Invalid mission id' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { status } = bodySchema.parse(body);
    const mission = await updateMissionStatusForAgent(agentId, missionId, status);

    if (!mission) {
      return NextResponse.json(
        { success: false, message: 'Mission not found or already processed' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: status === 'accepted' ? 'Mission accepted' : 'Mission declined',
      mission: {
        id: mission.id,
        status: mission.status,
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('PATCH agent mission error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update mission' },
      { status: 500 }
    );
  }
}
