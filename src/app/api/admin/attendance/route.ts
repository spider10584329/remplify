import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { listCompanyEmployeesAsWorkforce } from '@/lib/admin-employees-service';
import { listAttendanceForDate, upsertAttendance } from '@/lib/admin-workforce-service';
import { ATTENDANCE_STATUSES } from '@/lib/workforce-types';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const date = request.nextUrl.searchParams.get('date') ?? new Date().toISOString().slice(0, 10);

  try {
    const [rows, employees] = await Promise.all([
      listAttendanceForDate(adminId, date),
      listCompanyEmployeesAsWorkforce(adminId),
    ]);
    return NextResponse.json({ success: true, date, rows, employees });
  } catch (error) {
    console.error('GET admin attendance error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load attendance' },
      { status: 500 }
    );
  }
}

const upsertSchema = z.object({
  employeeId: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  status: z.enum(ATTENDANCE_STATUSES),
  notes: z.string().max(500).optional().nullable(),
});

export async function POST(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = upsertSchema.parse(body);
    const record = await upsertAttendance(
      adminId,
      data.employeeId,
      data.date,
      data.status,
      data.notes
    );

    if (!record) {
      return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 404 });
    }

    const rows = await listAttendanceForDate(adminId, data.date);
    return NextResponse.json({ success: true, rows });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST admin attendance error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update attendance' },
      { status: 500 }
    );
  }
}
