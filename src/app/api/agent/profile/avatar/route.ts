import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { getAvatarForUser, getAgentProfileForUser } from '@/lib/agent-profile-service';
import { prisma } from '@/lib/prisma';
import { validateImageBase64 } from '@/lib/file-encoding';
import { getDatabaseErrorMessage } from '@/lib/db-errors';

const avatarSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  base64: z.string().min(1),
});

export async function GET(request: NextRequest) {
  const userId = getAuthenticatedAgentId(request);
  if (!userId) {
    return new NextResponse(null, { status: 401 });
  }

  try {
    const avatar = await getAvatarForUser(userId);
    if (!avatar) {
      return new NextResponse(null, { status: 404 });
    }

    return new NextResponse(new Uint8Array(avatar.buffer), {
      status: 200,
      headers: {
        'Content-Type': avatar.mimeType,
        'Cache-Control': 'private, no-cache',
      },
    });
  } catch (error) {
    console.error('GET avatar error:', error);
    return new NextResponse(null, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const userId = getAuthenticatedAgentId(request);
  if (!userId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const avatar = avatarSchema.parse(body);
    const fileError = validateImageBase64(avatar.base64);
    if (fileError) {
      return NextResponse.json({ success: false, message: fileError }, { status: 400 });
    }

    await prisma.agentProfile.upsert({
      where: { user_id: userId },
      create: {
        user_id: userId,
        avatar_base64: avatar.base64,
        avatar_mime_type: avatar.mimeType,
        situation: 'temporary_worker',
        has_degree: true,
      },
      update: {
        avatar_base64: avatar.base64,
        avatar_mime_type: avatar.mimeType,
      },
    });

    const profile = await getAgentProfileForUser(userId);
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('POST avatar error:', error);
    return NextResponse.json(
      { success: false, message: getDatabaseErrorMessage(error) },
      { status: 503 }
    );
  }
}
