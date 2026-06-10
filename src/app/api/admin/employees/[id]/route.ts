import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import {
  listEmployeesForManager,
  updateCompanyEmployeeForManager,
} from '@/lib/admin-employees-service';

const profileSchema = z.object({
  managerJobId: z.number().int().positive().optional(),
  contact: z
    .object({
      lastName: z.string(),
      firstName: z.string(),
      email: z.string(),
      phone: z.string(),
    })
    .optional(),
  mailing: z
    .object({
      number: z.string(),
      street: z.string(),
      city: z.string(),
      postalCode: z.string(),
      country: z.string(),
    })
    .optional(),
  bank: z
    .object({
      iban: z.string(),
      bic: z.string(),
    })
    .optional(),
  situation: z.string().optional(),
  training: z
    .object({
      trainingName: z.string(),
      hasDegree: z.boolean(),
      diplomaFileName: z.string().nullable(),
    })
    .optional(),
});

export async function PATCH(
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
    return NextResponse.json({ success: false, message: 'Invalid id' }, { status: 400 });
  }

  try {
    const body = await request.json();
    const payload = profileSchema.parse(body);
    const employee = await updateCompanyEmployeeForManager(adminId, employeeId, payload);

    if (!employee) {
      return NextResponse.json({ success: false, message: 'Employee not found' }, { status: 404 });
    }

    const list = await listEmployeesForManager(adminId);
    return NextResponse.json({
      success: true,
      message: 'Employee updated',
      employee,
      ...list,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('PATCH admin employee error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to update employee' },
      { status: 500 }
    );
  }
}
