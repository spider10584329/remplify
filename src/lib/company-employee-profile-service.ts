import { CompanyEmployeeProfile, Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import type { AgentProfileUpdatePayload } from '@/lib/agent-profile-types';
import type { AgentProfileSummary } from '@/lib/admin-users-service';
import { mapProfile } from '@/lib/admin-users-service';

export function mapCompanyEmployeeProfile(
  profile: CompanyEmployeeProfile | null
): AgentProfileSummary | null {
  if (!profile) {
    return null;
  }

  return mapProfile(profile, []);
}

export async function upsertCompanyEmployeeProfile(
  employeeId: number,
  payload: AgentProfileUpdatePayload
) {
  const profileData: Partial<Prisma.CompanyEmployeeProfileUncheckedCreateInput> = {};

  if (payload.contact) {
    profileData.first_name = payload.contact.firstName.trim() || null;
    profileData.last_name = payload.contact.lastName.trim() || null;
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

    await tx.companyEmployeeProfile.upsert({
      where: { employee_id: employeeId },
      create: { employee_id: employeeId, ...createDefaults, ...profileData },
      update: profileData,
    });

  });
}

export async function copyAgentProfileToCompanyEmployee(userId: number, employeeId: number) {
  const agentProfile = await prisma.agentProfile.findUnique({
    where: { user_id: userId },
  });

  const data: Prisma.CompanyEmployeeProfileUncheckedCreateInput = {
    employee_id: employeeId,
    situation: 'temporary_worker',
    has_degree: true,
  };

  if (agentProfile) {
    Object.assign(data, {
      last_name: agentProfile.last_name,
      first_name: agentProfile.first_name,
      email: agentProfile.email,
      phone: agentProfile.phone,
      avatar_base64: agentProfile.avatar_base64,
      avatar_mime_type: agentProfile.avatar_mime_type,
      address_number: agentProfile.address_number,
      address_street: agentProfile.address_street,
      address_city: agentProfile.address_city,
      address_postal_code: agentProfile.address_postal_code,
      address_country: agentProfile.address_country,
      bank_iban: agentProfile.bank_iban,
      bank_bic: agentProfile.bank_bic,
      situation: agentProfile.situation,
      training_name: agentProfile.training_name,
      has_degree: agentProfile.has_degree,
      notification_prefs: agentProfile.notification_prefs,
    });
  }

  await prisma.companyEmployeeProfile.upsert({
    where: { employee_id: employeeId },
    create: data,
    update: data,
  });
}

export async function syncCompanyProfileToAgentUser(userId: number, employeeId: number) {
  const companyProfile = await prisma.companyEmployeeProfile.findUnique({
    where: { employee_id: employeeId },
  });
  if (!companyProfile) {
    return;
  }

  const { upsertAgentProfile } = await import('@/lib/agent-profile-service');
  await upsertAgentProfile(userId, {
    contact: {
      lastName: companyProfile.last_name ?? '',
      firstName: companyProfile.first_name ?? '',
      email: companyProfile.email ?? '',
      phone: companyProfile.phone ?? '',
    },
    mailing: {
      number: companyProfile.address_number ?? '',
      street: companyProfile.address_street ?? '',
      city: companyProfile.address_city ?? '',
      postalCode: companyProfile.address_postal_code ?? '',
      country: companyProfile.address_country ?? '',
    },
    bank: {
      iban: companyProfile.bank_iban ?? '',
      bic: companyProfile.bank_bic ?? '',
    },
    situation: companyProfile.situation ?? 'temporary_worker',
    training: {
      trainingName: companyProfile.training_name ?? '',
      hasDegree: companyProfile.has_degree ?? true,
      diplomaFileName: null,
    },
    notificationPrefs:
      companyProfile.notification_prefs && typeof companyProfile.notification_prefs === 'object'
        ? (companyProfile.notification_prefs as Record<string, string[]>)
        : undefined,
  });
}
