import { prisma } from '@/lib/prisma';
import { mapProfile, type AgentListItem, type AgentProfileSummary } from '@/lib/admin-users-service';
import type { AgentProfileUpdatePayload } from '@/lib/agent-profile-types';
import {
  copyAgentProfileToCompanyEmployee,
  mapCompanyEmployeeProfile,
  syncCompanyProfileToAgentUser,
  upsertCompanyEmployeeProfile,
} from '@/lib/company-employee-profile-service';
import { notifyJobAssignmentEnded } from '@/lib/notification-service';
import { formatEmployeeName } from '@/lib/workforce-types';
import {
  getJobListingFromManagerJobId,
  type CatalogSelection,
} from '@/lib/company-catalog-service';

export type CompanyEmployeeItem = {
  id: number;
  userId: number | null;
  username: string | null;
  managerId: number;
  managerJobId: number | null;
  jobListing: string | null;
  catalogSelection: CatalogSelection | null;
  profile: AgentProfileSummary | null;
};

const employeeInclude = {
  profile: true,
  user: { select: { username: true } },
  managerJob: {
    include: {
      service: { include: { establishment: true } },
    },
  },
} as const;

function mapCompanyEmployeeRow(
  row: {
    id: number;
    manager_id: number;
    user_id: number | null;
    manager_job_id: number | null;
    job_listing: string | null;
    user: { username: string } | null;
    profile: Parameters<typeof mapCompanyEmployeeProfile>[0];
    managerJob?: {
      id: number;
      name: string;
      service: {
        id: number;
        name: string;
        establishment: { id: number; name: string };
      };
    } | null;
  }
): CompanyEmployeeItem {
  const catalogSelection: CatalogSelection | null = row.managerJob
    ? {
        establishmentId: row.managerJob.service.establishment.id,
        establishmentName: row.managerJob.service.establishment.name,
        serviceId: row.managerJob.service.id,
        serviceName: row.managerJob.service.name,
        jobId: row.managerJob.id,
        jobName: row.managerJob.name,
      }
    : null;

  return {
    id: row.id,
    userId: row.user_id,
    username: row.user?.username ?? null,
    managerId: row.manager_id,
    managerJobId: row.manager_job_id,
    jobListing: row.job_listing,
    catalogSelection,
    profile: mapCompanyEmployeeProfile(row.profile),
  };
}

async function applyManagerJobToEmployee(
  managerId: number,
  employeeId: number,
  managerJobId: number
) {
  const resolved = await getJobListingFromManagerJobId(managerId, managerJobId);
  if (!resolved) {
    return null;
  }

  await prisma.companyEmployee.update({
    where: { id: employeeId },
    data: {
      manager_job_id: managerJobId,
      job_listing: resolved.label,
    },
  });

  return resolved;
}

async function listUsersEligibleForEmployeeRegistry(managerId: number) {
  const linkedRows = await prisma.$queryRaw<Array<{ user_id: number }>>`
    SELECT user_id FROM company_employees
    WHERE manager_id = ${managerId} AND user_id IS NOT NULL
  `;
  const linkedUserIds = linkedRows.map((row) => row.user_id);

  return prisma.user.findMany({
    where: {
      manager_id: managerId,
      ...(linkedUserIds.length > 0 ? { id: { notIn: linkedUserIds } } : {}),
    },
    include: {
      profile: true,
      attachments: { select: { category: true, file_name: true } },
    },
    orderBy: { id: 'desc' },
  });
}

export async function listEmployeesForManager(managerId: number) {
  const fromUserList = await listUsersEligibleForEmployeeRegistry(managerId);

  const pendingUsers: AgentListItem[] = fromUserList.map((user) => ({
    id: user.id,
    username: user.username,
    managerId: user.manager_id,
    isActive: user.isActive,
    status: user.isActive === 1 ? 'active' : 'pending',
    profile: user.profile ? mapProfile(user.profile, user.attachments) : null,
  }));

  if (!('companyEmployee' in prisma) || !prisma.companyEmployee) {
    return {
      employees: [],
      fromUserList: pendingUsers,
    };
  }

  const employees = await prisma.companyEmployee.findMany({
    where: { manager_id: managerId },
    include: employeeInclude,
    orderBy: { id: 'asc' },
  });

  return {
    employees: employees.map(mapCompanyEmployeeRow),
    fromUserList: pendingUsers,
  };
}

export async function registerEmployeeFromUserList(
  managerId: number,
  userId: number,
  managerJobId: number
) {
  const resolved = await getJobListingFromManagerJobId(managerId, managerJobId);
  if (!resolved) {
    return null;
  }
  const linked = await prisma.$queryRaw<Array<{ id: number }>>`
    SELECT id FROM company_employees
    WHERE manager_id = ${managerId} AND user_id = ${userId}
    LIMIT 1
  `;
  if (linked.length > 0) {
    return null;
  }

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      manager_id: managerId,
    },
    include: { profile: true },
  });

  if (!user) {
    return null;
  }

  const employee = await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: { isActive: 1 },
    });

    const created = await tx.companyEmployee.create({
      data: {
        manager_id: managerId,
        user_id: userId,
        manager_job_id: managerJobId,
        job_listing: resolved.label,
      },
      include: employeeInclude,
    });

    return created;
  });

  await copyAgentProfileToCompanyEmployee(userId, employee.id);

  const refreshed = await prisma.companyEmployee.findUnique({
    where: { id: employee.id },
    include: employeeInclude,
  });

  return refreshed ? mapCompanyEmployeeRow(refreshed) : null;
}

export async function updateCompanyEmployeeForManager(
  managerId: number,
  employeeId: number,
  payload: AgentProfileUpdatePayload & { managerJobId?: number }
) {
  const employee = await prisma.companyEmployee.findFirst({
    where: { id: employeeId, manager_id: managerId },
  });
  if (!employee) {
    return null;
  }

  if (payload.managerJobId !== undefined) {
    const applied = await applyManagerJobToEmployee(
      managerId,
      employeeId,
      payload.managerJobId
    );
    if (!applied) {
      return null;
    }
  }

  await upsertCompanyEmployeeProfile(employeeId, payload);

  if (employee.user_id) {
    await syncCompanyProfileToAgentUser(employee.user_id, employeeId);
  }

  const refreshed = await prisma.companyEmployee.findUnique({
    where: { id: employeeId },
    include: employeeInclude,
  });

  return refreshed ? mapCompanyEmployeeRow(refreshed) : null;
}

export async function getCompanyEmployeeForManager(managerId: number, employeeId: number) {
  const row = await prisma.companyEmployee.findFirst({
    where: { id: employeeId, manager_id: managerId },
    include: employeeInclude,
  });
  return row ? mapCompanyEmployeeRow(row) : null;
}

export async function dismissEmployeeFromJob(
  managerId: number,
  employeeId: number,
  reason?: string
) {
  const employee = await prisma.companyEmployee.findFirst({
    where: {
      id: employeeId,
      manager_id: managerId,
      OR: [{ manager_job_id: { not: null } }, { job_listing: { not: null } }],
    },
    include: employeeInclude,
  });

  if (!employee) {
    return null;
  }

  const jobTitle =
    employee.managerJob?.name ?? employee.job_listing?.trim() ?? 'Company position';
  const establishment =
    employee.managerJob?.service.establishment.name ?? 'Your company';
  const service = employee.managerJob?.service.name ?? null;

  await prisma.companyEmployee.update({
    where: { id: employeeId },
    data: {
      manager_job_id: null,
      job_listing: null,
    },
  });

  try {
    await notifyJobAssignmentEnded({
      userId: employee.user_id,
      employeeId: employee.id,
      jobTitle,
      establishment,
      service,
      reason,
      context: 'employee_registry',
    });
  } catch (error) {
    console.error('[Remplify] employee dismissal notification failed', error);
  }

  const refreshed = await prisma.companyEmployee.findUnique({
    where: { id: employeeId },
    include: employeeInclude,
  });

  return refreshed ? mapCompanyEmployeeRow(refreshed) : null;
}

export async function listCompanyEmployeesAsWorkforce(managerId: number) {
  const rows = await prisma.companyEmployee.findMany({
    where: { manager_id: managerId },
    include: { profile: true, user: { select: { username: true } } },
    orderBy: { id: 'asc' },
  });

  return rows.map((row) => ({
    id: row.id,
    userId: row.user_id,
    username: row.user?.username ?? `employee-${row.id}`,
    displayName: formatEmployeeName(
      row.user?.username ?? 'Employee',
      row.profile?.first_name,
      row.profile?.last_name
    ),
    email: row.profile?.email ?? null,
    jobListing: row.job_listing,
  }));
}
