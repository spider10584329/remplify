import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { listEmployeesForManager } from '@/lib/admin-employees-service';
import { getCompanyCatalogForManager } from '@/lib/company-catalog-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [data, catalog] = await Promise.all([
      listEmployeesForManager(adminId),
      getCompanyCatalogForManager(adminId),
    ]);
    return NextResponse.json({ success: true, catalog, ...data });
  } catch (error) {
    console.error('GET admin employees error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load employees' },
      { status: 500 }
    );
  }
}
