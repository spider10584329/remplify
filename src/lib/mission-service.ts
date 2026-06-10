import { prisma } from '@/lib/prisma';
import { formatOfferPeriod, parseDateOnly, toDateOnlyString } from '@/lib/workforce-types';
import {
  addUtcDays,
  dateToIsoWeekday,
  defaultWeeklySchedule,
  parseWeeklySchedule,
  type MissionStatus,
  type WeeklySchedule,
} from '@/lib/mission-schedule-types';

export type MissionCalendarBlock = {
  id: number;
  offerId: number;
  date: string;
  startHour: number;
  endHour: number;
  status: MissionStatus;
  title: string;
  establishment: string;
  service: string;
  jobTitle: string;
  shift: string | null;
  period: string;
};

function mapMissionRow(
  row: {
    id: number;
    offer_id: number;
    mission_date: Date;
    start_hour: number;
    end_hour: number;
    status: string;
    offer: {
      establishment: string;
      service: string;
      job_title: string;
      shift: string | null;
      period_start: Date;
      period_end: Date;
    };
  }
): MissionCalendarBlock {
  return {
    id: row.id,
    offerId: row.offer_id,
    date: toDateOnlyString(row.mission_date),
    startHour: row.start_hour,
    endHour: row.end_hour,
    status: row.status as MissionStatus,
    title: row.offer.job_title,
    establishment: row.offer.establishment,
    service: row.offer.service,
    jobTitle: row.offer.job_title,
    shift: row.offer.shift,
    period: formatOfferPeriod(row.offer.period_start, row.offer.period_end),
  };
}

export function generateMissionDates(
  periodStart: Date,
  periodEnd: Date,
  schedule: WeeklySchedule
): Date[] {
  const dates: Date[] = [];
  const weekdaySet = new Set(schedule.weekdays);
  let cursor = new Date(periodStart);
  const end = new Date(periodEnd);

  while (cursor <= end) {
    if (weekdaySet.has(dateToIsoWeekday(cursor))) {
      dates.push(new Date(cursor));
    }
    cursor = addUtcDays(cursor, 1);
  }
  return dates;
}

export async function createMissionsForSelectedOffer(
  managerId: number,
  offerId: number,
  userId: number
) {
  const offer = await prisma.jobOffer.findFirst({
    where: { id: offerId, manager_id: managerId },
  });
  if (!offer) {
    return [];
  }

  const schedule =
    parseWeeklySchedule(offer.weekly_schedule) ?? defaultWeeklySchedule(offer.shift);
  const missionDates = generateMissionDates(
    offer.period_start,
    offer.period_end,
    schedule
  );

  if (missionDates.length === 0) {
    return [];
  }

  await prisma.agentMission.deleteMany({
    where: { offer_id: offerId },
  });

  await prisma.agentMission.createMany({
    data: missionDates.map((missionDate) => ({
      offer_id: offerId,
      user_id: userId,
      manager_id: managerId,
      mission_date: missionDate,
      start_hour: schedule.startHour,
      end_hour: schedule.endHour,
      status: 'pending',
    })),
  });

  return prisma.agentMission.findMany({
    where: { offer_id: offerId, user_id: userId },
    include: {
      offer: {
        select: {
          establishment: true,
          service: true,
          job_title: true,
          shift: true,
          period_start: true,
          period_end: true,
        },
      },
    },
    orderBy: { mission_date: 'asc' },
  });
}

export async function listMissionsForAgentInRange(
  userId: number,
  rangeStart: string,
  rangeEnd: string
) {
  const start = parseDateOnly(rangeStart);
  const end = parseDateOnly(rangeEnd);

  const rows = await prisma.agentMission.findMany({
    where: {
      user_id: userId,
      mission_date: { gte: start, lte: end },
    },
    include: {
      offer: {
        select: {
          establishment: true,
          service: true,
          job_title: true,
          shift: true,
          period_start: true,
          period_end: true,
        },
      },
    },
    orderBy: [{ mission_date: 'asc' }, { start_hour: 'asc' }],
  });

  return rows.map(mapMissionRow);
}

export async function listMissionsForEmployeeUser(
  managerId: number,
  userId: number,
  limit = 50
) {
  const rows = await prisma.agentMission.findMany({
    where: { user_id: userId, manager_id: managerId },
    include: {
      offer: {
        select: {
          establishment: true,
          service: true,
          job_title: true,
          shift: true,
          period_start: true,
          period_end: true,
          status: true,
        },
      },
    },
    orderBy: { mission_date: 'desc' },
    take: limit,
  });

  return rows.map((row) => ({
    ...mapMissionRow(row),
    offerStatus: row.offer.status,
  }));
}

export async function listUpcomingMissionsForAgent(userId: number, limit = 10) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const rows = await prisma.agentMission.findMany({
    where: {
      user_id: userId,
      mission_date: { gte: today },
      status: { in: ['pending', 'accepted'] },
    },
    include: {
      offer: {
        select: {
          establishment: true,
          service: true,
          job_title: true,
          shift: true,
          period_start: true,
          period_end: true,
        },
      },
    },
    orderBy: { mission_date: 'asc' },
    take: limit,
  });

  return rows.map(mapMissionRow);
}

export async function updateMissionStatusForAgent(
  userId: number,
  missionId: number,
  status: 'accepted' | 'declined'
) {
  const mission = await prisma.agentMission.findFirst({
    where: { id: missionId, user_id: userId },
  });
  if (!mission || mission.status !== 'pending') {
    return null;
  }

  return prisma.agentMission.update({
    where: { id: missionId },
    data: { status },
    include: {
      offer: {
        select: {
          establishment: true,
          service: true,
          job_title: true,
          shift: true,
          period_start: true,
          period_end: true,
        },
      },
    },
  });
}

export async function countPendingMissionsForAgent(userId: number) {
  return prisma.agentMission.count({
    where: { user_id: userId, status: 'pending' },
  });
}
