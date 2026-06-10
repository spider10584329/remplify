import { AgentProfile, AgentProfileAttachment, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import {
  AgentProfileData,
  AgentProfileUpdatePayload,
  ATTACHMENT_CATEGORIES,
  AttachmentCategory,
  emptyAgentProfile,
  StoredFilePayload,
} from '@/lib/agent-profile-types';

type ProfileWithAttachments = AgentProfile & {
  user: { username: string };
  attachments?: AgentProfileAttachment[];
};

export async function getAgentProfileForUser(userId: number): Promise<AgentProfileData> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: {
      profile: true,
      attachments: true,
    },
  });

  if (!user) {
    throw new Error('User not found');
  }

  return mapProfileToClient(user.username, user.profile, user.attachments);
}

export async function upsertAgentProfile(
  userId: number,
  payload: AgentProfileUpdatePayload
): Promise<AgentProfileData> {
  const profileData: Partial<Prisma.AgentProfileUncheckedCreateInput> = {};

  if (payload.contact) {
    profileData.last_name = payload.contact.lastName.trim() || null;
    profileData.first_name = payload.contact.firstName.trim() || null;
    profileData.email = payload.contact.email.trim() || null;
    profileData.phone = payload.contact.phone.trim() || null;
  }

  if (payload.mailing) {
    profileData.address_number = payload.mailing.number.trim() || null;
    profileData.address_street = payload.mailing.street.trim() || null;
    profileData.address_city = payload.mailing.city.trim() || null;
    profileData.address_postal_code = payload.mailing.postalCode.trim() || null;
    profileData.address_country = payload.mailing.country.trim() || null;
  }

  if (payload.bank) {
    profileData.bank_iban = payload.bank.iban.trim() || null;
    profileData.bank_bic = payload.bank.bic.trim() || null;
  }

  if (payload.situation !== undefined) {
    profileData.situation = payload.situation.trim() || 'temporary_worker';
  }

  if (payload.training) {
    profileData.training_name = payload.training.trainingName.trim() || null;
    profileData.has_degree = payload.training.hasDegree;
  }

  if (payload.notificationPrefs !== undefined) {
    profileData.notification_prefs = payload.notificationPrefs;
  }

  if (payload.avatar !== undefined) {
    if (payload.avatar === null) {
      profileData.avatar_base64 = null;
      profileData.avatar_mime_type = null;
    } else {
      profileData.avatar_base64 = payload.avatar.base64;
      profileData.avatar_mime_type = payload.avatar.mimeType;
    }
  }

  await prisma.$transaction(async (tx) => {
    const createDefaults = {
      situation: 'temporary_worker',
      has_degree: true,
    };

    await tx.agentProfile.upsert({
      where: { user_id: userId },
      create: { user_id: userId, ...createDefaults, ...profileData },
      update: profileData,
    });

    if (payload.identity?.frontFile) {
      await upsertAttachment(tx, userId, ATTACHMENT_CATEGORIES.IDENTITY_FRONT, payload.identity.frontFile);
    }
    if (payload.identity?.backFile) {
      await upsertAttachment(tx, userId, ATTACHMENT_CATEGORIES.IDENTITY_BACK, payload.identity.backFile);
    }
    if (payload.training?.diplomaFile) {
      await upsertAttachment(
        tx,
        userId,
        ATTACHMENT_CATEGORIES.TRAINING_DIPLOMA,
        payload.training.diplomaFile
      );
    }
    if (payload.training && !payload.training.hasDegree) {
      await tx.agentProfileAttachment.deleteMany({
        where: { user_id: userId, category: ATTACHMENT_CATEGORIES.TRAINING_DIPLOMA },
      });
    }
  });

  return getAgentProfileForUser(userId);
}

async function upsertAttachment(
  tx: Prisma.TransactionClient,
  userId: number,
  category: AttachmentCategory,
  file: StoredFilePayload
) {
  await tx.agentProfileAttachment.upsert({
    where: {
      user_id_category: { user_id: userId, category },
    },
    create: {
      user_id: userId,
      category,
      file_name: file.fileName,
      mime_type: file.mimeType,
      content_base64: file.base64,
    },
    update: {
      file_name: file.fileName,
      mime_type: file.mimeType,
      content_base64: file.base64,
    },
  });
}

function mapProfileToClient(
  username: string,
  profile: AgentProfile | null,
  attachments: AgentProfileAttachment[]
): AgentProfileData {
  const data = emptyAgentProfile(username);

  if (profile) {
    data.contact = {
      lastName: profile.last_name ?? '',
      firstName: profile.first_name ?? '',
      email: profile.email ?? '',
      phone: profile.phone ?? '',
    };
    data.mailing = {
      number: profile.address_number ?? '',
      street: profile.address_street ?? '',
      city: profile.address_city ?? '',
      postalCode: profile.address_postal_code ?? '',
      country: profile.address_country ?? '',
    };
    data.bank = {
      iban: profile.bank_iban ?? '',
      bic: profile.bank_bic ?? '',
    };
    data.situation = profile.situation ?? 'temporary_worker';
    data.training = {
      trainingName: profile.training_name ?? '',
      hasDegree: profile.has_degree ?? true,
      diplomaFileName: null,
    };
    if (profile.notification_prefs && typeof profile.notification_prefs === 'object') {
      data.notificationPrefs = profile.notification_prefs as Record<string, string[]>;
    }
    if (profile.avatar_base64 && profile.avatar_mime_type) {
      data.avatar = {
        mimeType: profile.avatar_mime_type,
        hasAvatar: true,
      };
    }
  }

  const front = attachments.find((a) => a.category === ATTACHMENT_CATEGORIES.IDENTITY_FRONT);
  const back = attachments.find((a) => a.category === ATTACHMENT_CATEGORIES.IDENTITY_BACK);
  const diploma = attachments.find((a) => a.category === ATTACHMENT_CATEGORIES.TRAINING_DIPLOMA);

  data.identity = {
    frontFileName: front?.file_name ?? null,
    backFileName: back?.file_name ?? null,
  };
  if (diploma) {
    data.training.diplomaFileName = diploma.file_name;
  }

  return data;
}

export async function getAttachmentForUser(userId: number, category: AttachmentCategory) {
  const attachment = await prisma.agentProfileAttachment.findUnique({
    where: {
      user_id_category: { user_id: userId, category },
    },
    select: {
      file_name: true,
      mime_type: true,
      content_base64: true,
    },
  });

  if (!attachment?.content_base64) {
    return null;
  }

  return {
    fileName: attachment.file_name,
    mimeType: attachment.mime_type,
    buffer: Buffer.from(attachment.content_base64, 'base64'),
  };
}

export async function getAvatarForUser(userId: number) {
  const profile = await prisma.agentProfile.findUnique({
    where: { user_id: userId },
    select: { avatar_base64: true, avatar_mime_type: true },
  });

  if (!profile?.avatar_base64 || !profile.avatar_mime_type) {
    return null;
  }

  return {
    mimeType: profile.avatar_mime_type,
    buffer: Buffer.from(profile.avatar_base64, 'base64'),
  };
}
