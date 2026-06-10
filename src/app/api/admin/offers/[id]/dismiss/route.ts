import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { dismissSelectedFromOffer, listOffersForManager } from '@/lib/admin-workforce-service';

const dismissSchema = z.object({
  reason: z.string().max(500).optional(),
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
    const body = await request.json().catch(() => ({}));
    const { reason } = dismissSchema.parse(body);
    const offer = await dismissSelectedFromOffer(adminId, offerId, reason);

    if (!offer) {
      return NextResponse.json(
        {
          success: false,
          message: 'Offer not found or has no selected employee to dismiss',
        },
        { status: 404 }
      );
    }

    const offers = await listOffersForManager(adminId);

    return NextResponse.json({
      success: true,
      message: 'Employee dismissed. Email and SMS notifications were sent when contact details are on file.',
      offer,
      offers,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST admin dismiss from offer error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to dismiss employee' },
      { status: 500 }
    );
  }
}
