import { prisma } from '@/lib/prisma';
import { listCompanyEmployeesAsWorkforce } from '@/lib/admin-employees-service';
import { createMissionsForSelectedOffer } from '@/lib/mission-service';
import {
  notifyApplicationAccepted,
  notifyJobAssignmentEnded,
  notifySubstitutionAssigned,
} from '@/lib/notification-service';
import {
  defaultWeeklySchedule,
  parseWeeklySchedule,
  type WeeklySchedule,
} from '@/lib/mission-schedule-types';
import {
  ATTENDANCE_STATUSES,
  BID_STATUSES,
  formatEmployeeName,
  formatOfferPeriod,
  parseDateOnly,
  type AttendanceStatus,
  type BidStatus,
  type OfferStatus,
  type OfferVisibility,
} from '@/lib/workforce-types';
import { agentHasInviteAccess } from '@/lib/job-invitation-service';

export async function getWorkforceDashboardStats(managerId: number) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const [employees, todayAttendance, openOffers, pendingBids, activeSubstitutions] =
    await Promise.all([
      prisma.companyEmployee.count({ where: { manager_id: managerId } }),
      prisma.attendanceRecord.findMany({
        where: { manager_id: managerId, date: today },
      }),
      prisma.jobOffer.count({ where: { manager_id: managerId, status: 'open' } }),
      prisma.jobBid.count({
        where: {
          status: 'pending',
          offer: { manager_id: managerId, status: 'open' },
        },
      }),
      prisma.substitution.count({
        where: { manager_id: managerId, status: { in: ['planned', 'active'] } },
      }),
    ]);

  const absentToday = todayAttendance.filter((r) => r.status === 'absent').length;

  return {
    employees,
    absentToday,
    openOffers,
    pendingBids,
    activeSubstitutions,
  };
}

export async function listAttendanceForDate(managerId: number, dateStr: string) {
  const date = parseDateOnly(dateStr);
  const employees = await listCompanyEmployeesAsWorkforce(managerId);

  const records = await prisma.attendanceRecord.findMany({
    where: { manager_id: managerId, date },
  });

  const recordByEmployee = new Map(records.map((r) => [r.employee_id, r]));

  const substitutions = await prisma.substitution.findMany({
    where: { manager_id: managerId, date },
    include: {
      substituteEmployee: {
        include: {
          profile: { select: { first_name: true, last_name: true } },
          user: { select: { username: true } },
        },
      },
    },
  });

  const subByAbsent = new Map(substitutions.map((s) => [s.absent_employee_id, s]));

  return employees.map((employee) => {
    const record = recordByEmployee.get(employee.id);
    const sub = subByAbsent.get(employee.id);
    return {
      employeeId: employee.id,
      userId: employee.userId,
      username: employee.username,
      displayName: employee.displayName,
      email: employee.email,
      jobListing: employee.jobListing,
      status: (record?.status ?? 'present') as AttendanceStatus,
      notes: record?.notes ?? null,
      recordId: record?.id ?? null,
      substitute: sub
        ? {
            id: sub.id,
            substituteEmployeeId: sub.substitute_employee_id,
            substituteName: formatEmployeeName(
              sub.substituteEmployee.user?.username ?? 'Employee',
              sub.substituteEmployee.profile?.first_name,
              sub.substituteEmployee.profile?.last_name
            ),
          }
        : null,
    };
  });
}

export async function upsertAttendance(
  managerId: number,
  employeeId: number,
  dateStr: string,
  status: AttendanceStatus,
  notes?: string | null
) {
  if (!ATTENDANCE_STATUSES.includes(status)) {
    throw new Error('Invalid attendance status');
  }

  const employee = await prisma.companyEmployee.findFirst({
    where: { id: employeeId, manager_id: managerId },
  });
  if (!employee) {
    return null;
  }

  const date = parseDateOnly(dateStr);

  return prisma.attendanceRecord.upsert({
    where: { employee_id_date: { employee_id: employeeId, date } },
    create: {
      manager_id: managerId,
      employee_id: employeeId,
      date,
      status,
      notes: notes?.trim() || null,
    },
    update: {
      status,
      notes: notes?.trim() || null,
    },
  });
}

export async function listSubstitutions(managerId: number, dateStr?: string) {
  const where: { manager_id: number; date?: Date } = { manager_id: managerId };
  if (dateStr) {
    where.date = parseDateOnly(dateStr);
  }

  const rows = await prisma.substitution.findMany({
    where,
    include: {
      absentEmployee: {
        include: {
          profile: { select: { first_name: true, last_name: true } },
          user: { select: { username: true } },
        },
      },
      substituteEmployee: {
        include: {
          profile: { select: { first_name: true, last_name: true } },
          user: { select: { username: true } },
        },
      },
      offer: { select: { id: true, job_title: true, establishment: true } },
    },
    orderBy: [{ date: 'desc' }, { id: 'desc' }],
  });

  return rows.map((row) => ({
    id: row.id,
    date: row.date.toISOString().slice(0, 10),
    status: row.status,
    reason: row.reason,
    offerId: row.offer_id,
    offerLabel: row.offer
      ? `${row.offer.job_title} — ${row.offer.establishment}`
      : null,
    absentEmployee: {
      id: row.absent_employee_id,
      name: formatEmployeeName(
        row.absentEmployee.user?.username ?? 'Employee',
        row.absentEmployee.profile?.first_name,
        row.absentEmployee.profile?.last_name
      ),
    },
    substituteEmployee: {
      id: row.substitute_employee_id,
      name: formatEmployeeName(
        row.substituteEmployee.user?.username ?? 'Employee',
        row.substituteEmployee.profile?.first_name,
        row.substituteEmployee.profile?.last_name
      ),
    },
  }));
}

export async function createSubstitution(
  managerId: number,
  payload: {
    absentEmployeeId: number;
    substituteEmployeeId: number;
    date: string;
    reason?: string;
    offerId?: number;
  }
) {
  if (payload.absentEmployeeId === payload.substituteEmployeeId) {
    throw new Error('Substitute must be a different person');
  }

  const [absent, substitute] = await Promise.all([
    prisma.companyEmployee.findFirst({
      where: { id: payload.absentEmployeeId, manager_id: managerId },
    }),
    prisma.companyEmployee.findFirst({
      where: { id: payload.substituteEmployeeId, manager_id: managerId },
    }),
  ]);

  if (!absent || !substitute) {
    return null;
  }

  const date = parseDateOnly(payload.date);

  await upsertAttendance(managerId, payload.absentEmployeeId, payload.date, 'absent');

  const substitution = await prisma.substitution.create({
    data: {
      manager_id: managerId,
      absent_employee_id: payload.absentEmployeeId,
      substitute_employee_id: payload.substituteEmployeeId,
      date,
      reason: payload.reason?.trim() || null,
      offer_id: payload.offerId ?? null,
      status: 'planned',
    },
  });

  try {
    await notifySubstitutionAssigned({
      substitutionId: substitution.id,
      managerId,
    });
  } catch (error) {
    console.error('[Remplify] substitution notification failed', error);
  }

  return substitution;
}

export async function listOffersForManager(managerId: number) {
  const offers = await prisma.jobOffer.findMany({
    where: { manager_id: managerId },
    include: {
      _count: {
        select: {
          bids: true,
          invitations: { where: { status: { in: ['pending', 'accepted'] } } },
        },
      },
      selectedUser: {
        include: { profile: { select: { first_name: true, last_name: true } } },
      },
    },
    orderBy: { created_at: 'desc' },
  });

  return offers.map((offer) => ({
    id: offer.id,
    establishment: offer.establishment,
    service: offer.service,
    jobTitle: offer.job_title,
    period: formatOfferPeriod(offer.period_start, offer.period_end),
    periodStart: offer.period_start.toISOString().slice(0, 10),
    periodEnd: offer.period_end.toISOString().slice(0, 10),
    shift: offer.shift,
    description: offer.description,
    weeklySchedule: parseWeeklySchedule(offer.weekly_schedule),
    status: offer.status as OfferStatus,
    visibility: offer.visibility as OfferVisibility,
    isUrgent: offer.is_urgent,
    bidCount: offer._count.bids,
    invitationCount: offer._count.invitations,
    selectedUser: offer.selectedUser
      ? {
          id: offer.selected_user_id!,
          name: formatEmployeeName(
            offer.selectedUser.username,
            offer.selectedUser.profile?.first_name,
            offer.selectedUser.profile?.last_name
          ),
        }
      : null,
  }));
}

export async function createJobOffer(
  managerId: number,
  payload: {
    establishment: string;
    service: string;
    jobTitle: string;
    periodStart: string;
    periodEnd: string;
    shift?: string;
    description?: string;
    isUrgent?: boolean;
    weeklySchedule?: WeeklySchedule;
    visibility?: OfferVisibility;
  }
) {
  const shift = payload.shift?.trim() || null;
  const weeklySchedule =
    payload.weeklySchedule ?? defaultWeeklySchedule(shift);

  return prisma.jobOffer.create({
    data: {
      manager_id: managerId,
      establishment: payload.establishment.trim(),
      service: payload.service.trim(),
      job_title: payload.jobTitle.trim(),
      period_start: parseDateOnly(payload.periodStart),
      period_end: parseDateOnly(payload.periodEnd),
      shift,
      description: payload.description?.trim() || null,
      weekly_schedule: weeklySchedule,
      is_urgent: payload.isUrgent ?? false,
      visibility: payload.visibility ?? 'public',
      status: 'open',
    },
  });
}

export async function getOfferWithBids(managerId: number, offerId: number) {
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, manager_id: managerId },
    include: {
      bids: {
        include: {
          user: { include: { profile: { select: { first_name: true, last_name: true, email: true } } } },
        },
        orderBy: { created_at: 'desc' },
      },
      selectedUser: {
        include: { profile: { select: { first_name: true, last_name: true } } },
      },
    },
  });

  if (!offer) {
    return null;
  }

  return {
    id: offer.id,
    establishment: offer.establishment,
    service: offer.service,
    jobTitle: offer.job_title,
    period: formatOfferPeriod(offer.period_start, offer.period_end),
    shift: offer.shift,
    description: offer.description,
    status: offer.status,
    visibility: offer.visibility,
    isUrgent: offer.is_urgent,
    selectedUserId: offer.selected_user_id,
    bids: offer.bids.map((bid) => ({
      id: bid.id,
      userId: bid.user_id,
      username: bid.user.username,
      displayName: formatEmployeeName(
        bid.user.username,
        bid.user.profile?.first_name,
        bid.user.profile?.last_name
      ),
      email: bid.user.profile?.email ?? null,
      message: bid.message,
      status: bid.status as BidStatus,
      createdAt: bid.created_at.toISOString(),
    })),
  };
}

export async function updateBidStatus(
  managerId: number,
  offerId: number,
  bidId: number,
  status: BidStatus
) {
  if (!BID_STATUSES.includes(status) || status === 'selected') {
    throw new Error('Invalid bid status');
  }

  const bid = await prisma.jobBid.findFirst({
    where: { id: bidId, offer_id: offerId, offer: { manager_id: managerId } },
  });
  if (!bid) {
    return null;
  }

  return prisma.jobBid.update({
    where: { id: bidId },
    data: { status },
  });
}

export async function selectFinalCandidate(managerId: number, offerId: number, bidId: number) {
  const bid = await prisma.jobBid.findFirst({
    where: { id: bidId, offer_id: offerId, offer: { manager_id: managerId, status: 'open' } },
    include: { offer: true },
  });
  if (!bid) {
    return null;
  }

  await prisma.$transaction([
    prisma.jobBid.updateMany({
      where: { offer_id: offerId, id: { not: bidId } },
      data: { status: 'rejected' },
    }),
    prisma.jobBid.update({
      where: { id: bidId },
      data: { status: 'selected' },
    }),
    prisma.jobOffer.update({
      where: { id: offerId },
      data: {
        status: 'filled',
        selected_user_id: bid.user_id,
      },
    }),
  ]);

  const missions = await createMissionsForSelectedOffer(managerId, offerId, bid.user_id);

  try {
    await notifyApplicationAccepted({
      userId: bid.user_id,
      jobTitle: bid.offer.job_title,
      establishment: bid.offer.establishment,
      period: formatOfferPeriod(bid.offer.period_start, bid.offer.period_end),
      offerId,
      missionCount: missions.length,
    });
  } catch (error) {
    console.error('[Remplify] application accepted notification failed', error);
  }

  return getOfferWithBids(managerId, offerId);
}

export async function dismissSelectedFromOffer(
  managerId: number,
  offerId: number,
  reason?: string
) {
  const offer = await prisma.jobOffer.findFirst({
    where: {
      id: offerId,
      manager_id: managerId,
      status: 'filled',
      selected_user_id: { not: null },
    },
  });

  if (!offer) {
    return null;
  }

  const userId = offer.selected_user_id!;

  await prisma.$transaction([
    prisma.agentMission.deleteMany({
      where: { offer_id: offerId, user_id: userId },
    }),
    prisma.jobBid.updateMany({
      where: { offer_id: offerId, user_id: userId, status: 'selected' },
      data: { status: 'rejected' },
    }),
    prisma.jobOffer.update({
      where: { id: offerId },
      data: {
        status: 'open',
        selected_user_id: null,
      },
    }),
  ]);

  try {
    await notifyJobAssignmentEnded({
      userId,
      jobTitle: offer.job_title,
      establishment: offer.establishment,
      service: offer.service,
      period: formatOfferPeriod(offer.period_start, offer.period_end),
      reason,
      context: 'offer',
      offerId,
    });
  } catch (error) {
    console.error('[Remplify] job assignment ended notification failed', error);
  }

  return getOfferWithBids(managerId, offerId);
}

export async function deleteJobOffer(managerId: number, offerId: number) {
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, manager_id: managerId },
    select: { id: true },
  });

  if (!offer) {
    return null;
  }

  await prisma.jobOffer.delete({
    where: { id: offerId },
  });

  return offerId;
}

export async function listOpenOffersForAgent(managerId: number, agentId: number) {
  const offers = await prisma.jobOffer.findMany({
    where: {
      manager_id: managerId,
      status: 'open',
      visibility: 'public',
    },
    include: {
      bids: {
        where: { user_id: agentId },
        select: { id: true, status: true },
      },
    },
    orderBy: [{ is_urgent: 'desc' }, { created_at: 'desc' }],
  });

  return offers.map((offer) => ({
    id: offer.id,
    period: formatOfferPeriod(offer.period_start, offer.period_end),
    establishment: offer.establishment,
    service: offer.service,
    jobTitle: offer.job_title,
    isUrgent: offer.is_urgent,
    shift: offer.shift,
    description: offer.description,
    myBid: offer.bids[0]
      ? { id: offer.bids[0].id, status: offer.bids[0].status }
      : null,
  }));
}

export async function placeBid(agentId: number, offerId: number, message?: string) {
  const user = await prisma.user.findFirst({
    where: { id: agentId, isActive: 1 },
    select: { manager_id: true },
  });
  if (!user?.manager_id) {
    return null;
  }

  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, manager_id: user.manager_id, status: 'open' },
  });
  if (!offer) {
    return null;
  }

  if (offer.visibility === 'invite_only') {
    const hasAccess = await agentHasInviteAccess(agentId, offerId);
    if (!hasAccess) {
      return null;
    }
  }

  return prisma.jobBid.upsert({
    where: {
      offer_id_user_id: { offer_id: offerId, user_id: agentId },
    },
    create: {
      offer_id: offerId,
      user_id: agentId,
      message: message?.trim() || null,
      status: 'pending',
    },
    update: {
      message: message?.trim() || null,
      status: 'pending',
    },
  });
}
