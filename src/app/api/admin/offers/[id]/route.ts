import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { deleteJobOffer, getOfferWithBids, listOffersForManager } from '@/lib/admin-workforce-service';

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
    const offer = await getOfferWithBids(adminId, offerId);
    if (!offer) {
      return NextResponse.json({ success: false, message: 'Offer not found' }, { status: 404 });
    }
    return NextResponse.json({ success: true, offer });
  } catch (error) {
    console.error('GET admin offer error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load offer' },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
    const deletedId = await deleteJobOffer(adminId, offerId);
    if (!deletedId) {
      return NextResponse.json({ success: false, message: 'Offer not found' }, { status: 404 });
    }

    const offers = await listOffersForManager(adminId);

    return NextResponse.json({
      success: true,
      message: 'Job opening deleted',
      deletedId,
      offers,
    });
  } catch (error) {
    console.error('DELETE admin offer error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete offer' },
      { status: 500 }
    );
  }
}
