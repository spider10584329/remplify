import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { listMissionsForAgentInRange } from '@/lib/mission-service';
import { addUtcDays } from '@/lib/mission-schedule-types';
import { parseDateOnly, toDateOnlyString } from '@/lib/workforce-types';

export async function GET(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  const weekStartParam = request.nextUrl.searchParams.get('weekStart');
  let rangeStart: string;
  let rangeEnd: string;

  if (weekStartParam && /^\d{4}-\d{2}-\d{2}$/.test(weekStartParam)) {
    const start = parseDateOnly(weekStartParam);
    const end = addUtcDays(start, 6);
    rangeStart = weekStartParam;
    rangeEnd = toDateOnlyString(end);
  } else {
    const today = new Date();
    today.setUTCHours(0, 0, 0, 0);
    const day = today.getUTCDay();
    const diff = day === 0 ? -6 : 1 - day;
    const monday = new Date(today);
    monday.setUTCDate(monday.getUTCDate() + diff);
    rangeStart = toDateOnlyString(monday);
    rangeEnd = toDateOnlyString(addUtcDays(monday, 6));
  }

  try {
    const missions = await listMissionsForAgentInRange(agentId, rangeStart, rangeEnd);
    return NextResponse.json({
      success: true,
      rangeStart,
      rangeEnd,
      missions,
    });
  } catch (error) {
    console.error('GET agent schedule error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load schedule' },
      { status: 500 }
    );
  }
}
