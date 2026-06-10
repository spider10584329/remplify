import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { createJobOffer, listOffersForManager } from '@/lib/admin-workforce-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const offers = await listOffersForManager(adminId);
    return NextResponse.json({ success: true, offers });
  } catch (error) {
    console.error('GET admin offers error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load job offers' },
      { status: 500 }
    );
  }
}

const weeklyScheduleSchema = z
  .object({
    weekdays: z.array(z.number().int().min(1).max(7)).min(1),
    startHour: z.number().int().min(0).max(23),
    endHour: z.number().int().min(1).max(24),
  })
  .refine((s) => s.endHour > s.startHour, {
    message: 'End hour must be after start hour',
  });

const createSchema = z.object({
  establishment: z.string().min(1).max(255),
  service: z.string().min(1).max(255),
  jobTitle: z.string().min(1).max(255),
  periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  shift: z.string().max(50).optional(),
  description: z.string().max(5000).optional(),
  isUrgent: z.boolean().optional(),
  weeklySchedule: weeklyScheduleSchema.optional(),
  visibility: z.enum(['public', 'invite_only']).optional(),
});

export async function POST(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = createSchema.parse(body);
    const offer = await createJobOffer(adminId, data);
    const offers = await listOffersForManager(adminId);
    return NextResponse.json({ success: true, offer: { id: offer.id }, offers }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST admin offers error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create job offer' },
      { status: 500 }
    );
  }
}
