import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { listCompanyEmployeesAsWorkforce } from '@/lib/admin-employees-service';
import { createSubstitution, listSubstitutions } from '@/lib/admin-workforce-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const date = request.nextUrl.searchParams.get('date') ?? undefined;

  try {
    const [substitutions, employees] = await Promise.all([
      listSubstitutions(adminId, date),
      listCompanyEmployeesAsWorkforce(adminId),
    ]);
    return NextResponse.json({ success: true, substitutions, employees });
  } catch (error) {
    console.error('GET admin substitutions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load substitutions' },
      { status: 500 }
    );
  }
}

const createSchema = z.object({
  absentEmployeeId: z.number().int().positive(),
  substituteEmployeeId: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  reason: z.string().max(500).optional(),
  offerId: z.number().int().positive().optional(),
});

export async function POST(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = createSchema.parse(body);
    const row = await createSubstitution(adminId, data);

    if (!row) {
      return NextResponse.json(
        { success: false, message: 'Invalid employees for substitution' },
        { status: 404 }
      );
    }

    const substitutions = await listSubstitutions(adminId, data.date);
    return NextResponse.json({ success: true, substitutions }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    if (error instanceof Error && error.message.includes('different person')) {
      return NextResponse.json({ success: false, message: error.message }, { status: 400 });
    }
    console.error('POST admin substitutions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to create substitution' },
      { status: 500 }
    );
  }
}
