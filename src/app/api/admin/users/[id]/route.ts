import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { getAgentForManager, setAgentActiveForManager } from '@/lib/admin-users-service';
import { z } from 'zod';

const updateSchema = z.object({
  isActive: z.union([z.literal(0), z.literal(1)]),
});

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const agentId = Number.parseInt(id, 10);
  if (Number.isNaN(agentId)) {
    return NextResponse.json({ success: false, message: 'Invalid user id' }, { status: 400 });
  }

  try {
    const user = await getAgentForManager(adminId, agentId);
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'User not found or not managed by you' },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error('GET admin user error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load user' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const agentId = Number.parseInt(id, 10);
  if (Number.isNaN(agentId)) {
    return NextResponse.json({ success: false, message: 'Invalid user id' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { isActive } = updateSchema.parse(body);

    const updated = await setAgentActiveForManager(adminId, agentId, isActive);
    if (!updated) {
      return NextResponse.json(
        { success: false, message: 'User not found or not managed by you' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: isActive === 1 ? 'User approved' : 'User deactivated',
      user: {
        id: updated.id,
        username: updated.username,
        managerId: updated.manager_id,
        isActive: updated.isActive,
        status: updated.isActive === 1 ? 'active' : 'pending',
      },
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }

    console.error('PATCH admin user error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update user' },
      { status: 500 }
    );
  }
}
