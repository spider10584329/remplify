import { Prisma } from '@prisma/client';
import { prisma } from '@/lib/prisma';
import { getMergedNotificationPrefs } from '@/lib/agent-profile-completion';
import { emptyAgentProfile } from '@/lib/agent-profile-types';
import type { AgentProfileData } from '@/lib/agent-profile-types';
import {
  dateToIsoWeekday,
  parseWeeklySchedule,
  WEEKDAY_OPTIONS,
  type WeeklySchedule,
} from '@/lib/mission-schedule-types';
import { formatEmployeeName } from '@/lib/workforce-types';
import nodemailer from 'nodemailer';

export type NotificationChannel = 'email' | 'sms' | 'app';

const EVENT_PREF_MAP: Record<string, string> = {
  application_accepted: 'accepted',
  application_rejected: 'rejected',
  job_assignment_ended: 'dismissed',
  job_invitation: 'invitation',
  new_mission: 'new-mission',
  mission_reminder: 'reminder',
  mission_cancellation: 'cancellation',
  substitution_assigned: 'substitution',
};

/**
 * Admin-triggered events that always attempt email + SMS using profile contact
 * (agent_profiles or company_employee_profiles), regardless of notification prefs.
 */
const FORCE_ALL_CHANNELS_TYPES = new Set([
  'application_accepted',
  'job_assignment_ended',
  'job_invitation',
  'substitution_assigned',
]);

type SendParams = {
  userId: number;
  type: string;
  title: string;
  body: string;
  payload?: Record<string, unknown>;
};

const smtpHost = process.env.SMS_SMTP_HOST;
const smtpPort = Number(process.env.SMS_SMTP_PORT ?? 465);
const smtpSecure = process.env.SMS_SMTP_SECURE === 'true';
const smtpUser = process.env.SMS_SMTP_USER;
const smtpPass = process.env.SMS_SMTP_PASS;
const mailFrom = process.env.SMS_SMTP_USER;
const smsGatewayAddress = process.env.SMS_GATEWAY_ADDRESS;
const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

const mailTransporter =
  smtpHost && smtpUser && smtpPass
    ? nodemailer.createTransport({
        host: smtpHost,
        port: Number.isFinite(smtpPort) ? smtpPort : 465,
        secure: smtpSecure,
        auth: {
          user: smtpUser,
          pass: smtpPass,
        },
      })
    : null;

function normalizePhoneNumber(phone: string): string {
  return phone.replace(/[^\d+]/g, '');
}

function resolveSmsRecipient(phone: string): string | null {
  if (!smsGatewayAddress) return null;

  const normalizedPhone = normalizePhoneNumber(phone);
  if (!normalizedPhone) return null;

  // Supports templates like "{phone}@gateway.tld".
  if (smsGatewayAddress.includes('{phone}')) {
    return smsGatewayAddress.replaceAll('{phone}', normalizedPhone);
  }

  // Supports domain-only values, e.g. "gateway.tld" => "<phone>@gateway.tld".
  if (!smsGatewayAddress.includes('@')) {
    return `${normalizedPhone}@${smsGatewayAddress}`;
  }

  // Fallback to a fixed gateway inbox/endpoint address.
  return smsGatewayAddress;
}

async function loadAgentContact(userId: number) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  if (!user) return null;

  const profile: AgentProfileData = {
    ...emptyAgentProfile(user.username),
    contact: {
      firstName: user.profile?.first_name ?? '',
      lastName: user.profile?.last_name ?? '',
      email: user.profile?.email ?? '',
      phone: user.profile?.phone ?? '',
    },
    notificationPrefs:
      (user.profile?.notification_prefs as Record<string, string[]> | null) ?? {},
  };

  return {
    email: profile.contact.email.trim(),
    phone: profile.contact.phone.trim(),
    prefs: getMergedNotificationPrefs(profile),
  };
}

function channelsForEvent(
  prefs: Record<string, string[]>,
  type: string
): NotificationChannel[] {
  if (FORCE_ALL_CHANNELS_TYPES.has(type)) {
    return ['app', 'email', 'sms'];
  }

  const prefKey = EVENT_PREF_MAP[type] ?? type;
  const selected = prefs[prefKey] ?? [];
  const channels: NotificationChannel[] = ['app'];
  if (selected.includes('email')) channels.push('email');
  if (selected.includes('sms')) channels.push('sms');
  return [...new Set(channels)];
}

type ContactInfo = {
  email: string;
  phone: string;
  prefs: Record<string, string[]>;
};

function formatHourLabel(hour: number): string {
  return `${String(hour).padStart(2, '0')}:00`;
}

function weekdayLabel(weekday: number): string {
  return WEEKDAY_OPTIONS.find((d) => d.value === weekday)?.label ?? `Day ${weekday}`;
}

function formatScheduleForDate(schedule: WeeklySchedule | null, date: Date): string {
  if (!schedule) {
    return 'Follow the schedule communicated by your manager.';
  }

  const weekday = dateToIsoWeekday(date);
  if (!schedule.weekdays.includes(weekday)) {
    return `No recurring shift on ${weekdayLabel(weekday)}; follow manager instructions for this date.`;
  }

  return `${weekdayLabel(weekday)}: ${formatHourLabel(schedule.startHour)} – ${formatHourLabel(schedule.endHour)}`;
}

async function loadSubstituteContact(employeeId: number): Promise<
  | (ContactInfo & { userId: number | null })
  | null
> {
  const employee = await prisma.companyEmployee.findUnique({
    where: { id: employeeId },
    include: {
      profile: true,
      user: { include: { profile: true } },
    },
  });
  if (!employee) return null;

  const agentContact = employee.user_id ? await loadAgentContact(employee.user_id) : null;

  const email = (agentContact?.email || employee.profile?.email || '').trim();
  const phone = (agentContact?.phone || employee.profile?.phone || '').trim();

  const companyPrefs =
    (employee.profile?.notification_prefs as Record<string, string[]> | null) ?? {};
  const prefs = agentContact?.prefs ?? getMergedNotificationPrefs({
    ...emptyAgentProfile(employee.user?.username ?? 'employee'),
    notificationPrefs: companyPrefs,
  });

  return { userId: employee.user_id, email, phone, prefs };
}

export function buildSubstitutionDutyMessage(params: {
  date: string;
  absentName: string;
  absentRole: string;
  establishment: string;
  service: string;
  jobTitle: string;
  shift: string | null;
  scheduleLine: string;
  description: string | null;
  reason: string | null;
  attendanceNotes: string | null;
}): string {
  const lines = [
    `You have been assigned as substitute on ${params.date}.`,
    '',
    'Duties and tasks:',
    `• Cover for: ${params.absentName} (${params.absentRole})`,
    `• Establishment: ${params.establishment}`,
    `• Service: ${params.service}`,
    `• Position: ${params.jobTitle}`,
  ];

  if (params.shift) {
    lines.push(`• Shift: ${params.shift}`);
  }

  lines.push(`• Hours on this date: ${params.scheduleLine}`);

  if (params.description?.trim()) {
    lines.push(`• Task details: ${params.description.trim()}`);
  }

  if (params.reason?.trim()) {
    lines.push(`• Reason for absence: ${params.reason.trim()}`);
  }

  if (params.attendanceNotes?.trim()) {
    lines.push(`• Additional notes: ${params.attendanceNotes.trim()}`);
  }

  lines.push('', 'Please confirm your availability and report on site as scheduled.');

  return lines.join('\n');
}

async function deliverChannel(
  channel: NotificationChannel,
  contact: { email: string; phone: string },
  title: string,
  body: string
): Promise<{ channel: NotificationChannel; status: string; detail: string }> {
  if (channel === 'email') {
    if (!contact.email) {
      return { channel, status: 'skipped', detail: 'No email on file' };
    }
    if (!mailTransporter || !mailFrom) {
      return {
        channel,
        status: 'failed',
        detail: 'SMTP configuration missing',
      };
    }

    try {
      await mailTransporter.sendMail({
        from: `Remplify <${mailFrom}>`,
        to: contact.email,
        subject: title,
        text: `${body}\n\nOpen Remplify: ${appUrl}`,
        html: `<p>${body}</p><p><a href="${appUrl}">Open Remplify</a></p>`,
      });
      return { channel, status: 'sent', detail: contact.email };
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown SMTP error';
      console.error('[Remplify email] send failed', error);
      return { channel, status: 'failed', detail };
    }
  }

  if (channel === 'sms') {
    if (!contact.phone) {
      return { channel, status: 'skipped', detail: 'No phone on file' };
    }
    if (!mailTransporter || !mailFrom) {
      return {
        channel,
        status: 'failed',
        detail: 'SMTP configuration missing',
      };
    }

    const smsRecipient = resolveSmsRecipient(contact.phone);
    if (!smsRecipient) {
      return {
        channel,
        status: 'failed',
        detail: 'SMS gateway configuration missing',
      };
    }

    try {
      const normalizedPhone = normalizePhoneNumber(contact.phone);
      const text = `To: ${normalizedPhone}\n${title}\n${body}`;
      await mailTransporter.sendMail({
        from: `Remplify <${mailFrom}>`,
        to: smsRecipient,
        subject: `SMS:${normalizedPhone}`,
        text,
      });
      return { channel, status: 'sent', detail: normalizedPhone };
    } catch (error) {
      const detail = error instanceof Error ? error.message : 'Unknown SMS gateway error';
      console.error('[Remplify SMS] send failed', error);
      return { channel, status: 'failed', detail };
    }
  }

  console.info(`[Remplify app] ${title} — ${body}`);
  return { channel, status: 'sent', detail: 'in_app' };
}

async function persistDeliveries(
  notificationId: number,
  contact: ContactInfo,
  type: string,
  title: string,
  body: string,
  includeApp: boolean
) {
  let channels = channelsForEvent(contact.prefs, type);
  if (!includeApp) {
    channels = channels.filter((channel) => channel !== 'app');
  }

  const deliveries = await Promise.all(
    channels.map(async (channel) => {
      const result = await deliverChannel(channel, contact, title, body);
      return prisma.notificationDelivery.create({
        data: {
          notification_id: notificationId,
          channel: result.channel,
          status: result.status,
          detail: result.detail,
        },
      });
    })
  );

  if (FORCE_ALL_CHANNELS_TYPES.has(type)) {
    const summary = deliveries.map((d) => `${d.channel}:${d.status}`).join(', ');
    console.info(`[Remplify notify] ${type} user delivery — ${summary}`);
  }

  return deliveries;
}

export async function sendAgentNotification(params: SendParams) {
  const contact = await loadAgentContact(params.userId);
  if (!contact) {
    return null;
  }

  const notification = await prisma.agentNotification.create({
    data: {
      user_id: params.userId,
      type: params.type,
      title: params.title,
      body: params.body,
      payload: (params.payload ?? undefined) as Prisma.InputJsonValue | undefined,
    },
  });

  const deliveries = await persistDeliveries(
    notification.id,
    contact,
    params.type,
    params.title,
    params.body,
    true
  );

  return { notification, deliveries };
}

export async function notifySubstitutionAssigned(params: {
  substitutionId: number;
  managerId: number;
}) {
  const substitution = await prisma.substitution.findFirst({
    where: { id: params.substitutionId, manager_id: params.managerId },
    include: {
      absentEmployee: {
        include: {
          profile: { select: { first_name: true, last_name: true } },
          user: { select: { username: true } },
          managerJob: {
            include: {
              service: { include: { establishment: true } },
            },
          },
        },
      },
      offer: true,
    },
  });

  if (!substitution) {
    return null;
  }

  const contact = await loadSubstituteContact(substitution.substitute_employee_id);
  if (!contact) {
    return null;
  }

  const attendance = await prisma.attendanceRecord.findUnique({
    where: {
      employee_id_date: {
        employee_id: substitution.absent_employee_id,
        date: substitution.date,
      },
    },
    select: { notes: true },
  });

  const absent = substitution.absentEmployee;
  const absentName = formatEmployeeName(
    absent.user?.username ?? 'Employee',
    absent.profile?.first_name,
    absent.profile?.last_name
  );
  const absentRole =
    absent.job_listing?.trim() ||
    absent.managerJob?.name ||
    'Company employee';

  const offer = substitution.offer;
  const establishment =
    offer?.establishment ??
    absent.managerJob?.service.establishment.name ??
    'See manager';
  const service =
    offer?.service ?? absent.managerJob?.service.name ?? 'See manager';
  const jobTitle = offer?.job_title ?? absentRole;
  const schedule = parseWeeklySchedule(offer?.weekly_schedule ?? null);
  const dateLabel = substitution.date.toISOString().slice(0, 10);

  const body = buildSubstitutionDutyMessage({
    date: dateLabel,
    absentName,
    absentRole,
    establishment,
    service,
    jobTitle,
    shift: offer?.shift ?? null,
    scheduleLine: formatScheduleForDate(schedule, substitution.date),
    description: offer?.description ?? null,
    reason: substitution.reason,
    attendanceNotes: attendance?.notes ?? null,
  });

  const title = `Substitution assignment — ${dateLabel}`;
  const payload = {
    substitutionId: substitution.id,
    date: dateLabel,
    absentEmployeeId: substitution.absent_employee_id,
    offerId: substitution.offer_id,
  };

  if (contact.userId) {
    const notification = await prisma.agentNotification.create({
      data: {
        user_id: contact.userId,
        type: 'substitution_assigned',
        title,
        body,
        payload,
      },
    });

    const deliveries = await persistDeliveries(
      notification.id,
      contact,
      'substitution_assigned',
      title,
      body,
      true
    );

    return { notification, deliveries };
  }

  const deliveries = await Promise.all(
    (['email', 'sms'] as const).map(async (channel) => {
      const result = await deliverChannel(channel, contact, title, body);
      return { channel: result.channel, status: result.status, detail: result.detail };
    })
  );

  console.info(
    `[Remplify notify] substitution_assigned (employee ${substitution.substitute_employee_id}) — ${deliveries.map((d) => `${d.channel}:${d.status}`).join(', ')}`
  );

  return { notification: null, deliveries };
}

export async function notifyJobInvitation(params: {
  userId: number;
  jobTitle: string;
  establishment: string;
  service: string;
  period: string;
  offerId: number;
  invitationId: number;
  managerMessage?: string | null;
}) {
  const title = `Job invitation — ${params.jobTitle}`;
  const lines = [
    `You are invited to apply for ${params.jobTitle} at ${params.establishment}.`,
    `Service: ${params.service}`,
    `Period: ${params.period}`,
    '',
    'Sign in to Remplify to review and accept or decline this invitation.',
  ];
  if (params.managerMessage?.trim()) {
    lines.splice(4, 0, `Message: ${params.managerMessage.trim()}`, '');
  }

  return sendAgentNotification({
    userId: params.userId,
    type: 'job_invitation',
    title,
    body: lines.join('\n'),
    payload: {
      offerId: params.offerId,
      invitationId: params.invitationId,
    },
  });
}

export async function notifyApplicationAccepted(params: {
  userId: number;
  jobTitle: string;
  establishment: string;
  period: string;
  offerId: number;
  missionCount: number;
}) {
  const title = 'Application accepted';
  const body = `You have been selected for ${params.jobTitle} at ${params.establishment} (${params.period}). ${params.missionCount} mission slot(s) are waiting for your confirmation in My schedule.`;

  return sendAgentNotification({
    userId: params.userId,
    type: 'application_accepted',
    title,
    body,
    payload: {
      offerId: params.offerId,
      missionCount: params.missionCount,
    },
  });
}

function buildJobAssignmentEndedBody(params: {
  jobTitle: string;
  establishment: string;
  service?: string | null;
  period?: string | null;
  reason?: string | null;
  context: 'offer' | 'employee_registry';
}) {
  const lines = [
    `Your assignment as ${params.jobTitle} has ended.`,
    `Establishment: ${params.establishment}`,
  ];
  if (params.service?.trim()) {
    lines.push(`Service: ${params.service.trim()}`);
  }
  if (params.period?.trim()) {
    lines.push(`Period: ${params.period.trim()}`);
  }
  if (params.context === 'offer') {
    lines.push('This job opening is open again for other candidates.');
  } else {
    lines.push('You are no longer registered for this job role in the company employee registry.');
  }
  if (params.reason?.trim()) {
    lines.push(`Reason: ${params.reason.trim()}`);
  }
  lines.push('', 'Contact your manager if you have questions.');
  return lines.join('\n');
}

/** Notify agent or company employee profile when dismissed from a job role or offer. */
export async function notifyJobAssignmentEnded(params: {
  userId?: number | null;
  employeeId?: number;
  jobTitle: string;
  establishment: string;
  service?: string | null;
  period?: string | null;
  reason?: string | null;
  context: 'offer' | 'employee_registry';
  offerId?: number;
}) {
  const title = `Job assignment ended — ${params.jobTitle}`;
  const body = buildJobAssignmentEndedBody(params);
  const payload = {
    offerId: params.offerId ?? null,
    employeeId: params.employeeId ?? null,
    context: params.context,
  };

  if (params.userId) {
    return sendAgentNotification({
      userId: params.userId,
      type: 'job_assignment_ended',
      title,
      body,
      payload,
    });
  }

  if (!params.employeeId) {
    return null;
  }

  const contact = await loadSubstituteContact(params.employeeId);
  if (!contact) {
    return null;
  }

  const deliveries = await Promise.all(
    (['email', 'sms'] as const).map(async (channel) => {
      const result = await deliverChannel(channel, contact, title, body);
      return { channel: result.channel, status: result.status, detail: result.detail };
    })
  );

  console.info(
    `[Remplify notify] job_assignment_ended (employee ${params.employeeId}) — ${deliveries.map((d) => `${d.channel}:${d.status}`).join(', ')}`
  );

  return { notification: null, deliveries };
}

export async function listNotificationsForAgent(userId: number, unreadOnly = false) {
  const rows = await prisma.agentNotification.findMany({
    where: {
      user_id: userId,
      ...(unreadOnly ? { read_at: null } : {}),
    },
    orderBy: { created_at: 'desc' },
    take: 50,
    include: {
      deliveries: { select: { channel: true, status: true } },
    },
  });

  return rows.map((row) => ({
    id: row.id,
    type: row.type,
    title: row.title,
    body: row.body,
    payload: row.payload,
    readAt: row.read_at?.toISOString() ?? null,
    createdAt: row.created_at.toISOString(),
    channels: row.deliveries.map((d) => d.channel),
  }));
}

export async function markNotificationRead(userId: number, notificationId: number) {
  const row = await prisma.agentNotification.findFirst({
    where: { id: notificationId, user_id: userId },
  });
  if (!row) return null;

  return prisma.agentNotification.update({
    where: { id: notificationId },
    data: { read_at: new Date() },
  });
}

export async function countUnreadNotifications(userId: number) {
  return prisma.agentNotification.count({
    where: { user_id: userId, read_at: null },
  });
}
