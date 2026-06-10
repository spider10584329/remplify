import { NextRequest, NextResponse } from 'next/server';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { getCompanyCatalogForManager } from '@/lib/company-catalog-service';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const agentId = getAuthenticatedAgentId(request);
  if (!agentId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: agentId },
      select: { manager_id: true },
    });

    if (!user?.manager_id) {
      return NextResponse.json({ success: true, catalog: [] });
    }

    const catalog = await getCompanyCatalogForManager(user.manager_id);
    return NextResponse.json({ success: true, catalog });
  } catch (error) {
    console.error('GET agent company catalog error:', error);
    return NextResponse.json(
      { success: false, message: 'Failed to load company catalog' },
      { status: 500 }
    );
  }
}
