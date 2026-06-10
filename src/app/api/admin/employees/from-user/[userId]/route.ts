import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import {
  listEmployeesForManager,
  registerEmployeeFromUserList,
} from '@/lib/admin-employees-service';
import { getCompanyCatalogForManager } from '@/lib/company-catalog-service';

const bodySchema = z.object({
  managerJobId: z.number().int().positive(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ userId: string }> }
) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { userId: userIdParam } = await params;
  const userId = Number.parseInt(userIdParam, 10);
  if (Number.isNaN(userId)) {
    return NextResponse.json({ success: false, message: 'Invalid user id' }, { status: 400 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    const { managerJobId } = bodySchema.parse(body);
    const employee = await registerEmployeeFromUserList(adminId, userId, managerJobId);

    if (!employee) {
      return NextResponse.json(
        {
          success: false,
          message:
            'User not found, already registered, or invalid establishment/service/job selection',
        },
        { status: 404 }
      );
    }

    const [list, catalog] = await Promise.all([
      listEmployeesForManager(adminId),
      getCompanyCatalogForManager(adminId),
    ]);
    return NextResponse.json({
      success: true,
      message: 'Registered as company employee',
      employee,
      catalog,
      ...list,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST register employee from user error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to register employee' },
      { status: 500 }
    );
  }
}
