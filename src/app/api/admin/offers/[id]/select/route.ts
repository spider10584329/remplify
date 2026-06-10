import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { selectFinalCandidate } from '@/lib/admin-workforce-service';

const selectSchema = z.object({
  bidId: z.number().int().positive(),
});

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
    const { bidId } = selectSchema.parse(body);
    const offer = await selectFinalCandidate(adminId, offerId, bidId);

    if (!offer) {
      return NextResponse.json(
        { success: false, message: 'Offer or bid not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Final candidate selected',
      offer,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST admin select candidate error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to select candidate' },
      { status: 500 }
    );
  }
}
