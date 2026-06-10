import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAdminId } from '@/lib/agent-auth';
import { searchAgentsForInvite } from '@/lib/job-invitation-service';

export async function GET(request: NextRequest) {
  const adminId = getAuthenticatedAdminId(request);
  if (!adminId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const query = searchParams.get('q') ?? '';
  const trainingName = searchParams.get('training') ?? undefined;
  const hasDegreeParam = searchParams.get('hasDegree');
  const hasDegree =
    hasDegreeParam === 'true' ? true : hasDegreeParam === 'false' ? false : undefined;

  try {
    const users = await searchAgentsForInvite(adminId, query, {
      trainingName,
      hasDegree,
      activeOnly: true,
    });
    return NextResponse.json({ success: true, users });
  } catch (error) {
    console.error('GET invite candidates error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to search candidates' },
      { status: 500 }
    );
  }
}
