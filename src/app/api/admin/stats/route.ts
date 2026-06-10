import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { getWorkforceDashboardStats } from '@/lib/admin-workforce-service';
import { listAgentsForManager } from '@/lib/admin-users-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [workforce, users] = await Promise.all([
      getWorkforceDashboardStats(adminId),
      listAgentsForManager(adminId),
    ]);

    return NextResponse.json({
      success: true,
      users: users.stats,
      workforce,
    });
  } catch (error) {
    console.error('GET admin stats error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load dashboard stats' },
      { status: 500 }
    );
  }
}
