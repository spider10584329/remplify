import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedAgentId } from '@/lib/agent-auth';
import { getAgentProfileForUser, upsertAgentProfile } from '@/lib/agent-profile-service';
import { validateAttachmentBase64, validateImageBase64 } from '@/lib/file-encoding';
import { getDatabaseErrorMessage, getDatabaseLoadErrorMessage } from '@/lib/db-errors';

const filePayloadSchema = z.object({
  fileName: z.string().min(1).max(255),
  mimeType: z.string().min(1).max(100),
  base64: z.string().min(1),
});

const updateSchema = z.object({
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
  identity: z
    .object({
      frontFileName: z.string().nullable(),
      backFileName: z.string().nullable(),
      frontFile: filePayloadSchema.nullable().optional(),
      backFile: filePayloadSchema.nullable().optional(),
    })
    .optional(),
  training: z
    .object({
      trainingName: z.string(),
      hasDegree: z.boolean(),
      diplomaFileName: z.string().nullable(),
      diplomaFile: filePayloadSchema.nullable().optional(),
    })
    .optional(),
  situation: z.string().optional(),
  notificationPrefs: z.record(z.string(), z.array(z.string())).optional(),
  avatar: filePayloadSchema.nullable().optional(),
});

function validateFiles(payload: z.infer<typeof updateSchema>) {
  if (payload.avatar?.base64) {
    const err = validateImageBase64(payload.avatar.base64);
    if (err) return err;
  }
  for (const file of [
    payload.identity?.frontFile,
    payload.identity?.backFile,
    payload.training?.diplomaFile,
  ]) {
    if (file?.base64) {
      const err = validateAttachmentBase64(file.base64);
      if (err) return err;
    }
  }
  return null;
}

export async function GET(request: NextRequest) {
  const userId = getAuthenticatedAgentId(request);
  if (!userId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const profile = await getAgentProfileForUser(userId);
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    console.error('GET agent profile error:', error);
    return NextResponse.json(
      { success: false, message: getDatabaseLoadErrorMessage(error) },
      { status: 503 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const userId = getAuthenticatedAgentId(request);
  if (!userId) {
    return NextResponse.json({ success: false, message: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const payload = updateSchema.parse(body);
    const fileError = validateFiles(payload);
    if (fileError) {
      return NextResponse.json({ success: false, message: fileError }, { status: 400 });
    }

    const profile = await upsertAgentProfile(userId, payload);
    return NextResponse.json({ success: true, profile });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { success: false, message: 'Validation error', details: error.issues },
        { status: 400 }
      );
    }
    console.error('PUT agent profile error:', error);
    return NextResponse.json(
      { success: false, message: getDatabaseErrorMessage(error) },
      { status: 503 }
    );
  }
}
