import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import {
  inviteUsersToOffer,
  listInvitationsForOffer,
} from '@/lib/job-invitation-service';

const inviteSchema = z.object({
  userIds: z.array(z.number().int().positive()).min(1),
  message: z.string().max(2000).optional(),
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
  const offerId = Number.parseInt(id, 10);
  if (Number.isNaN(offerId)) {
    return NextResponse.json({ success: false, message: 'Invalid offer id' }, { status: 400 });
  }

  try {
    const data = await listInvitationsForOffer(adminId, offerId);
    if (!data) {
      return NextResponse.json({ success: false, message: 'Offer not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, ...data });
  } catch (error) {
    console.error('GET offer invitations error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load invitations' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await params;
  const offerId = Number.parseInt(id, 10);
  if (Number.isNaN(offerId)) {
    return NextResponse.json({ success: false, message: 'Invalid offer id' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { userIds, message } = inviteSchema.parse(body);
    const result = await inviteUsersToOffer(adminId, offerId, userIds, message);

    if (!result) {
      return NextResponse.json(
        { success: false, message: 'Offer not found or not open for invitations' },
        { status: 404 }
      );
    }

    const invitations = await listInvitationsForOffer(adminId, offerId);

    return NextResponse.json({
      success: true,
      message: `${result.invited} invitation(s) sent`,
      ...result,
      invitations: invitations?.invitations ?? [],
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST offer invitations error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to send invitations' },
      { status: 500 }
    );
  }
}
