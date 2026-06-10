import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { dismissEmployeeFromJob, listEmployeesForManager } from '@/lib/admin-employees-service';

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
  const employeeId = Number.parseInt(id, 10);
  if (Number.isNaN(employeeId)) {
    return NextResponse.json({ success: false, message: 'Invalid employee id' }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { reason } = dismissSchema.parse(body);
    const employee = await dismissEmployeeFromJob(adminId, employeeId, reason);

    if (!employee) {
      return NextResponse.json(
        {
          success: false,
          message: 'Employee not found or not assigned to a job role',
        },
        { status: 404 }
      );
    }

    const { employees, fromUserList } = await listEmployeesForManager(adminId);

    return NextResponse.json({
      success: true,
      message: 'Employee dismissed from job role. Email and SMS notifications were sent when contact details are on file.',
      employee,
      employees,
      fromUserList,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST admin dismiss employee error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to dismiss employee' },
      { status: 500 }
    );
  }
}
