import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { getManagedAgentId } from '@/lib/admin-users-service';
import { getAvatarForUser } from '@/lib/agent-profile-service';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return new NextResponse(null, { status: 401 });
  }

  const { id } = await params;
  const agentId = Number.parseInt(id, 10);
  if (Number.isNaN(agentId)) {
    return new NextResponse(null, { status: 400 });
  }

  const managedId = await getManagedAgentId(adminId, agentId);
  if (!managedId) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const avatar = await getAvatarForUser(managedId);
    if (!avatar) {
      return new NextResponse(null, { status: 404 });
    }

    return new NextResponse(new Uint8Array(avatar.buffer), {
      status: 200,
      headers: {
        'Content-Type': avatar.mimeType,
        'Cache-Control': 'private, max-age=300',
      },
    });
  } catch (error) {
    console.error('GET admin user avatar error:', error);
    return new NextResponse(null, { status: 500 });
  }
}
