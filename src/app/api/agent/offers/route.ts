import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { prisma } from '@/lib/prisma';
import { listOpenOffersForAgent, placeBid } from '@/lib/admin-workforce-service';
import { z } from 'zod';

export async function GET(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: agentId },
      select: { manager_id: true },
    });

    if (!user?.manager_id) {
      return NextResponse.json({ success: true, offers: [] });
    }

    const offers = await listOpenOffersForAgent(user.manager_id, agentId);
    return NextResponse.json({ success: true, offers });
  } catch (error) {
    console.error('GET agent offers error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load offers' },
      { status: 500 }
    );
  }
}

const bidSchema = z.object({
  offerId: z.number().int().positive(),
  message: z.string().max(2000).optional(),
});

export async function POST(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { offerId, message } = bidSchema.parse(body);
    const bid = await placeBid(agentId, offerId, message);

    if (!bid) {
      return NextResponse.json(
        { success: false, message: 'Offer not available for bidding' },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { success: true, message: 'Application submitted', bidId: bid.id },
      { status: 201 }
    );
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST agent bid error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to submit application' },
      { status: 500 }
    );
  }
}
