import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { prisma } from '@/lib/prisma';
import { listMissionsForEmployeeUser } from '@/lib/mission-service';

export async function GET(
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
    const employee = await prisma.companyEmployee.findFirst({
      where: { id: employeeId, manager_id: adminId },
      select: { user_id: true, job_listing: true },
    });

    if (!employee) {
      return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 404 });
    }

    if (!employee.user_id) {
      return NextResponse.json({
        success: true,
        missions: [],
        message: 'This employee has no linked user account yet.',
      });
    }

    const missions = await listMissionsForEmployeeUser(adminId, employee.user_id);
    return NextResponse.json({
      success: true,
      jobListing: employee.job_listing,
      missions,
    });
  } catch (error) {
    console.error('GET employee missions error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load missions' },
      { status: 500 }
    );
  }
}
