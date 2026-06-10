import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { getOfferWithBids, updateBidStatus } from '@/lib/admin-workforce-service';
import { BID_STATUSES } from '@/lib/workforce-types';

const patchSchema = z.object({
  status: z.enum(['pending', 'shortlisted', 'rejected'] as const),
});

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; bidId: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { id, bidId } = await params;
  const offerId = Number.parseInt(id, 10);
  const bidIdNum = Number.parseInt(bidId, 10);
  if (Number.isNaN(offerId) || Number.isNaN(bidIdNum)) {
    return NextResponse.json({ success: false, message: 'Invalid id' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const { status } = patchSchema.parse(body);

    if (!BID_STATUSES.includes(status)) {
      return NextResponse.json({ success: false, message: 'Invalid status' }, { status: 400 });
    }

    const updated = await updateBidStatus(adminId, offerId, bidIdNum, status);
    if (!updated) {
      return NextResponse.json({ success: false, message: 'Bid not found' }, { status: 404 });
    }

    const offer = await getOfferWithBids(adminId, offerId);
    return NextResponse.json({ success: true, offer });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('PATCH admin bid error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update bid' },
      { status: 500 }
    );
  }
}
