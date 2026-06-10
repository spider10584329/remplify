import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { getManagedAgentId } from '@/lib/admin-users-service';
import { getAttachmentForUser } from '@/lib/agent-profile-service';
import {
  ATTACHMENT_CATEGORIES,
  type AttachmentCategory,
} from '@/lib/agent-profile-types';

const ALLOWED_CATEGORIES = new Set<string>(Object.values(ATTACHMENT_CATEGORIES));

function isAttachmentCategory(value: string): value is AttachmentCategory {
  return ALLOWED_CATEGORIES.has(value);
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; category: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return new NextResponse(null, { status: 401 });
  }

  const { id, category } = await params;
  const agentId = Number.parseInt(id, 10);
  if (Number.isNaN(agentId) || !isAttachmentCategory(category)) {
    return new NextResponse(null, { status: 400 });
  }

  const managedId = await getManagedAgentId(adminId, agentId);
  if (!managedId) {
    return new NextResponse(null, { status: 404 });
  }

  try {
    const attachment = await getAttachmentForUser(managedId, category);
    if (!attachment) {
      return new NextResponse(null, { status: 404 });
    }

    return new NextResponse(new Uint8Array(attachment.buffer), {
      status: 200,
      headers: {
        'Content-Type': attachment.mimeType,
        'Content-Disposition': `inline; filename="${attachment.fileName}"`,
        'Cache-Control': 'private, max-age=300',
      },
    });
  } catch (error) {
    console.error('GET admin user attachment error:', error);
    return new NextResponse(null, { status: 500 });
  }
}
