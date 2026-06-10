import { NextRequest, NextResponse } from 'next/server';
import { Prisma } from '@prisma/client';
import { z } from 'zod';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import {
  createEstablishment,
  createJob,
  createService,
  deleteEstablishment,
  deleteJob,
  deleteService,
  getCompanyCatalogForManager,
} from '@/lib/company-catalog-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const catalog = await getCompanyCatalogForManager(adminId);
    return NextResponse.json({ success: true, catalog });
  } catch (error) {
    console.error('GET admin company catalog error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load company catalog' },
      { status: 500 }
    );
  }
}

const createSchema = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('establishment'),
    name: z.string().min(1).max(255),
  }),
  z.object({
    type: z.literal('service'),
    name: z.string().min(1).max(255),
    establishmentId: z.number().int().positive(),
  }),
  z.object({
    type: z.literal('job'),
    name: z.string().min(1).max(255),
    serviceId: z.number().int().positive(),
  }),
]);

const deleteSchema = z.object({
  type: z.enum(['establishment', 'service', 'job']),
  id: z.number().int().positive(),
});

export async function POST(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = createSchema.parse(body);

    if (data.type === 'establishment') {
      await createEstablishment(adminId, data.name);
    } else if (data.type === 'service') {
      const row = await createService(adminId, data.establishmentId, data.name);
      if (!row) {
        return NextResponse.json(
          { success: false, message: 'Establishment not found' },
          { status: 404 }
        );
      }
    } else {
      const row = await createJob(adminId, data.serviceId, data.name);
      if (!row) {
        return NextResponse.json(
          { success: false, message: 'Service not found' },
          { status: 404 }
        );
      }
    }

    const catalog = await getCompanyCatalogForManager(adminId);
    return NextResponse.json({ success: true, catalog }, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === 'P2002'
    ) {
      return NextResponse.json(
        { success: false, message: 'This name already exists at this level' },
        { status: 400 }
      );
    }
    console.error('POST admin company catalog error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to add catalog item' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const data = deleteSchema.parse(body);

    let ok = false;
    if (data.type === 'establishment') {
      ok = await deleteEstablishment(adminId, data.id);
    } else if (data.type === 'service') {
      ok = await deleteService(adminId, data.id);
    } else {
      ok = await deleteJob(adminId, data.id);
    }

    if (!ok) {
      return NextResponse.json({ success: false, message: 'Item not found' }, { status: 404 });
    }

    const catalog = await getCompanyCatalogForManager(adminId);
    return NextResponse.json({ success: true, catalog });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('DELETE admin company catalog error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to delete catalog item' },
      { status: 500 }
    );
  }
}
