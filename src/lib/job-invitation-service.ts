import { prisma } from '@/lib/prisma';
import { listAgentsForManager } from '@/lib/admin-users-service';
import { notifyJobInvitation } from '@/lib/notification-service';
import {
  formatEmployeeName,
  formatOfferPeriod,
  type InvitationStatus,
  type OfferVisibility,
} from '@/lib/workforce-types';

const ACTIVE_INVITATION_STATUSES: InvitationStatus[] = ['pending', 'accepted'];

function mapInvitationRow(
  row: {
    id: number;
    offer_id: number;
    user_id: number;
    message: string | null;
    status: string;
    bid_id: number | null;
    created_at: Date;
    responded_at: Date | null;
    user: {
      username: string;
      profile: { first_name: string | null; last_name: string | null; email: string | null } | null;
    };
  },
  offer?: {
    establishment: string;
    service: string;
    job_title: string;
    period_start: Date;
    period_end: Date;
    visibility: string;
  }
) {
  return {
    id: row.id,
    offerId: row.offer_id,
    userId: row.user_id,
    username: row.user.username,
    displayName: formatEmployeeName(
      row.user.username,
      row.user.profile?.first_name,
      row.user.profile?.last_name
    ),
    email: row.user.profile?.email ?? null,
    message: row.message,
    status: row.status as InvitationStatus,
    bidId: row.bid_id,
    createdAt: row.created_at.toISOString(),
    respondedAt: row.responded_at?.toISOString() ?? null,
    offer: offer
      ? {
          establishment: offer.establishment,
          service: offer.service,
          jobTitle: offer.job_title,
          period: formatOfferPeriod(offer.period_start, offer.period_end),
          visibility: offer.visibility as OfferVisibility,
        }
      : undefined,
  };
}

export async function inviteUsersToOffer(
  managerId: number,
  offerId: number,
  userIds: number[],
  message?: string
) {
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, manager_id: managerId, status: 'open' },
  });
  if (!offer || userIds.length === 0) {
    return null;
  }

  const uniqueIds = [...new Set(userIds)];
  const agents = await prisma.user.findMany({
    where: { id: { in: uniqueIds }, manager_id: managerId, isActive: 1 },
    select: { id: true },
  });
  const validIds = new Set(agents.map((a) => a.id));
  const trimmedMessage = message?.trim() || null;
  const period = formatOfferPeriod(offer.period_start, offer.period_end);

  const results = await Promise.all(
    uniqueIds.filter((id) => validIds.has(id)).map(async (userId) => {
      const existing = await prisma.jobOfferInvitation.findUnique({
        where: { offer_id_user_id: { offer_id: offerId, user_id: userId } },
      });

      if (existing?.status === 'accepted') {
        return { userId, skipped: true as const, reason: 'already_accepted' };
      }
      if (existing?.status === 'pending') {
        return { userId, skipped: true as const, reason: 'already_pending' };
      }

      const invitation = await prisma.jobOfferInvitation.upsert({
        where: { offer_id_user_id: { offer_id: offerId, user_id: userId } },
        create: {
          offer_id: offerId,
          user_id: userId,
          manager_id: managerId,
          message: trimmedMessage,
          status: 'pending',
        },
        update: {
          message: trimmedMessage,
          status: 'pending',
          bid_id: null,
          responded_at: null,
        },
      });

      try {
        await notifyJobInvitation({
          userId,
          jobTitle: offer.job_title,
          establishment: offer.establishment,
          service: offer.service,
          period,
          offerId,
          invitationId: invitation.id,
          managerMessage: trimmedMessage,
        });
      } catch (error) {
        console.error('[Remplify] job invitation notification failed', error);
      }

      return { userId, skipped: false as const, invitationId: invitation.id };
    })
  );

  return {
    offerId,
    results,
    invited: results.filter((r) => !r.skipped).length,
  };
}

export async function listInvitationsForOffer(managerId: number, offerId: number) {
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, manager_id: managerId },
  });
  if (!offer) {
    return null;
  }

  const rows = await prisma.jobOfferInvitation.findMany({
    where: {
      offer_id: offerId,
      manager_id: managerId,
      status: { in: ACTIVE_INVITATION_STATUSES },
    },
    include: {
      user: {
        include: { profile: { select: { first_name: true, last_name: true, email: true } } },
      },
    },
    orderBy: [{ status: 'asc' }, { created_at: 'desc' }],
  });

  return {
    offer: {
      id: offer.id,
      jobTitle: offer.job_title,
      visibility: offer.visibility,
    },
    invitations: rows.map((row) => mapInvitationRow(row, offer)),
  };
}

export async function listInvitationsForAgent(agentId: number) {
  const rows = await prisma.jobOfferInvitation.findMany({
    where: { user_id: agentId, status: 'pending' },
    include: {
      offer: true,
      user: {
        include: { profile: { select: { first_name: true, last_name: true, email: true } } },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return rows.map((row) => mapInvitationRow(row, row.offer));
}

export async function respondToInvitation(
  agentId: number,
  invitationId: number,
  action: 'accept' | 'decline'
) {
  const invitation = await prisma.jobOfferInvitation.findFirst({
    where: { id: invitationId, user_id: agentId, status: 'pending' },
    include: { offer: true },
  });

  if (!invitation) {
    return null;
  }

  const offer = invitation.offer;
  if (offer.status !== 'open') {
    return { error: 'offer_closed' as const };
  }

  if (action === 'decline') {
    await prisma.jobOfferInvitation.update({
      where: { id: invitationId },
      data: { status: 'declined', responded_at: new Date() },
    });
    return { action: 'decline' as const };
  }

  const bid = await prisma.jobBid.upsert({
    where: {
      offer_id_user_id: { offer_id: offer.id, user_id: agentId },
    },
    create: {
      offer_id: offer.id,
      user_id: agentId,
      message: invitation.message,
      status: 'pending',
    },
    update: {
      status: 'pending',
      message: invitation.message,
    },
  });

  await prisma.jobOfferInvitation.update({
    where: { id: invitationId },
    data: {
      status: 'accepted',
      bid_id: bid.id,
      responded_at: new Date(),
    },
  });

  return {
    action: 'accept' as const,
    bidId: bid.id,
    offerId: offer.id,
  };
}

export async function searchAgentsForInvite(
  managerId: number,
  query: string,
  options?: { trainingName?: string; hasDegree?: boolean; activeOnly?: boolean }
) {
  const { users } = await listAgentsForManager(managerId);
  const q = query.trim().toLowerCase();

  return users.filter((user) => {
    if (options?.activeOnly !== false && user.status !== 'active') {
      return false;
    }
    const p = user.profile;
    if (options?.trainingName?.trim()) {
      const needle = options.trainingName.trim().toLowerCase();
      if (!p?.trainingName?.toLowerCase().includes(needle)) {
        return false;
      }
    }
    if (options?.hasDegree !== undefined && p?.hasDegree !== options.hasDegree) {
      return false;
    }
    if (!q) {
      return true;
    }
    const haystack = [
      user.username,
      p?.firstName,
      p?.lastName,
      p?.email,
      p?.phone,
      p?.trainingName,
      p?.situation,
    ]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export async function agentHasInviteAccess(agentId: number, offerId: number) {
  const invitation = await prisma.jobOfferInvitation.findFirst({
    where: {
      offer_id: offerId,
      user_id: agentId,
      status: { in: ['pending', 'accepted'] },
    },
  });
  return Boolean(invitation);
}
