import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { listAgentsForManager } from '@/lib/admin-users-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { users, stats } = await listAgentsForManager(adminId);
    return NextResponse.json({ success: true, users, stats });
  } catch (error) {
    console.error('GET admin users error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load users' },
      { status: 500 }
    );
  }
}
