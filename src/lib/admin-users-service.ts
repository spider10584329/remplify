import { prisma } from '@/lib/prisma';
import { ATTACHMENT_CATEGORIES } from '@/lib/agent-profile-types';

export type AgentProfileSummary = {
  firstName: string | null;
  lastName: string | null;
  email: string | null;
  phone: string | null;
  hasAvatar: boolean;
  mailing: {
    number: string | null;
    street: string | null;
    city: string | null;
    postalCode: string | null;
    country: string | null;
  };
  bank: {
    iban: string | null;
    bic: string | null;
  };
  situation: string | null;
  trainingName: string | null;
  hasDegree: boolean | null;
  identity: {
    frontFileName: string | null;
    backFileName: string | null;
  };
  trainingDiplomaFileName: string | null;
  createdAt: string | null;
  updatedAt: string | null;
};

export type AgentListItem = {
  id: number;
  username: string;
  managerId: number | null;
  isActive: number | null;
  status: 'pending' | 'active';
  profile: AgentProfileSummary | null;
};

export type AdminAgentStats = {
  total: number;
  pending: number;
  active: number;
};

function mapAgentStatus(isActive: number | null): 'pending' | 'active' {
  return isActive === 1 ? 'active' : 'pending';
}

export function mapProfile(
  profile: {
    first_name: string | null;
    last_name: string | null;
    email: string | null;
    phone: string | null;
    avatar_base64: string | null;
    avatar_mime_type: string | null;
    address_number: string | null;
    address_street: string | null;
    address_city: string | null;
    address_postal_code: string | null;
    address_country: string | null;
    bank_iban: string | null;
    bank_bic: string | null;
    situation: string | null;
    training_name: string | null;
    has_degree: boolean | null;
    created_at: Date;
    updated_at: Date;
  },
  attachments: { category: string; file_name: string }[]
): AgentProfileSummary {
  const front = attachments.find((a) => a.category === ATTACHMENT_CATEGORIES.IDENTITY_FRONT);
  const back = attachments.find((a) => a.category === ATTACHMENT_CATEGORIES.IDENTITY_BACK);
  const diploma = attachments.find((a) => a.category === ATTACHMENT_CATEGORIES.TRAINING_DIPLOMA);

  return {
    firstName: profile.first_name,
    lastName: profile.last_name,
    email: profile.email,
    phone: profile.phone,
    hasAvatar: Boolean(profile.avatar_base64 && profile.avatar_mime_type),
    mailing: {
      number: profile.address_number,
      street: profile.address_street,
      city: profile.address_city,
      postalCode: profile.address_postal_code,
      country: profile.address_country,
    },
    bank: {
      iban: profile.bank_iban,
      bic: profile.bank_bic,
    },
    situation: profile.situation,
    trainingName: profile.training_name,
    hasDegree: profile.has_degree,
    identity: {
      frontFileName: front?.file_name ?? null,
      backFileName: back?.file_name ?? null,
    },
    trainingDiplomaFileName: diploma?.file_name ?? null,
    createdAt: profile.created_at.toISOString(),
    updatedAt: profile.updated_at.toISOString(),
  };
}

export async function listAgentsForManager(managerId: number): Promise<{
  users: AgentListItem[];
  stats: AdminAgentStats;
}> {
  const agents = await prisma.user.findMany({
    where: { manager_id: managerId },
    include: {
      profile: true,
      attachments: {
        select: { category: true, file_name: true },
      },
    },
    orderBy: [{ isActive: 'asc' }, { id: 'desc' }],
  });

  const users: AgentListItem[] = agents.map((agent) => ({
    id: agent.id,
    username: agent.username,
    managerId: agent.manager_id,
    isActive: agent.isActive,
    status: mapAgentStatus(agent.isActive),
    profile: agent.profile
      ? mapProfile(agent.profile, agent.attachments)
      : null,
  }));

  const stats: AdminAgentStats = {
    total: users.length,
    pending: users.filter((user) => user.status === 'pending').length,
    active: users.filter((user) => user.status === 'active').length,
  };

  return { users, stats };
}

export async function setAgentActiveForManager(
  managerId: number,
  agentId: number,
  isActive: number
) {
  const agent = await prisma.user.findFirst({
    where: {
      id: agentId,
      manager_id: managerId,
    },
  });

  if (!agent) {
    return null;
  }

  return prisma.user.update({
    where: { id: agentId },
    data: { isActive },
    select: {
      id: true,
      username: true,
      manager_id: true,
      isActive: true,
    },
  });
}

export async function getManagedAgentId(managerId: number, agentId: number) {
  const agent = await prisma.user.findFirst({
    where: { id: agentId, manager_id: managerId },
    select: { id: true },
  });
  return agent?.id ?? null;
}

export async function getAgentForManager(
  managerId: number,
  agentId: number
): Promise<AgentListItem | null> {
  const agent = await prisma.user.findFirst({
    where: { id: agentId, manager_id: managerId },
    include: {
      profile: true,
      attachments: {
        select: { category: true, file_name: true },
      },
    },
  });

  if (!agent) {
    return null;
  }

  return {
    id: agent.id,
    username: agent.username,
    managerId: agent.manager_id,
    isActive: agent.isActive,
    status: mapAgentStatus(agent.isActive),
    profile: agent.profile ? mapProfile(agent.profile, agent.attachments) : null,
  };
}
