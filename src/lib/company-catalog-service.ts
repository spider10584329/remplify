import { prisma } from '@/lib/prisma';

export type CatalogJob = { id: number; name: string };
export type CatalogService = { id: number; name: string; jobs: CatalogJob[] };
export type CatalogEstablishment = {
  id: number;
  name: string;
  services: CatalogService[];
};

export type CatalogSelection = {
  establishmentId: number;
  establishmentName: string;
  serviceId: number;
  serviceName: string;
  jobId: number;
  jobName: string;
};

export function buildJobListingLabel(
  establishmentName: string,
  serviceName: string,
  jobName: string
): string {
  return `${establishmentName} — ${serviceName} — ${jobName}`;
}

export async function resolveManagerJobForManager(managerId: number, managerJobId: number) {
  return prisma.managerJob.findFirst({
    where: { id: managerJobId, manager_id: managerId },
    include: {
      service: { include: { establishment: true } },
    },
  });
}

export async function getJobListingFromManagerJobId(
  managerId: number,
  managerJobId: number
): Promise<{ label: string; selection: CatalogSelection } | null> {
  const job = await resolveManagerJobForManager(managerId, managerJobId);
  if (!job) {
    return null;
  }

  const selection: CatalogSelection = {
    establishmentId: job.service.establishment.id,
    establishmentName: job.service.establishment.name,
    serviceId: job.service.id,
    serviceName: job.service.name,
    jobId: job.id,
    jobName: job.name,
  };

  return {
    label: buildJobListingLabel(
      selection.establishmentName,
      selection.serviceName,
      selection.jobName
    ),
    selection,
  };
}

export async function getCompanyCatalogForManager(
  managerId: number
): Promise<CatalogEstablishment[]> {
  const rows = await prisma.managerEstablishment.findMany({
    where: { manager_id: managerId },
    include: {
      services: {
        orderBy: { name: 'asc' },
        include: {
          jobs: { orderBy: { name: 'asc' } },
        },
      },
    },
    orderBy: { name: 'asc' },
  });

  return rows.map((est) => ({
    id: est.id,
    name: est.name,
    services: est.services.map((svc) => ({
      id: svc.id,
      name: svc.name,
      jobs: svc.jobs.map((job) => ({ id: job.id, name: job.name })),
    })),
  }));
}

export async function createEstablishment(managerId: number, name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Name is required');
  }

  return prisma.managerEstablishment.create({
    data: { manager_id: managerId, name: trimmed },
  });
}

export async function createService(
  managerId: number,
  establishmentId: number,
  name: string
) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Name is required');
  }

  const establishment = await prisma.managerEstablishment.findFirst({
    where: { id: establishmentId, manager_id: managerId },
  });
  if (!establishment) {
    return null;
  }

  return prisma.managerService.create({
    data: {
      manager_id: managerId,
      establishment_id: establishmentId,
      name: trimmed,
    },
  });
}

export async function createJob(managerId: number, serviceId: number, name: string) {
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Name is required');
  }

  const service = await prisma.managerService.findFirst({
    where: { id: serviceId, manager_id: managerId },
  });
  if (!service) {
    return null;
  }

  return prisma.managerJob.create({
    data: {
      manager_id: managerId,
      service_id: serviceId,
      name: trimmed,
    },
  });
}

export async function deleteEstablishment(managerId: number, id: number) {
  const row = await prisma.managerEstablishment.findFirst({
    where: { id, manager_id: managerId },
  });
  if (!row) {
    return false;
  }
  await prisma.managerEstablishment.delete({ where: { id } });
  return true;
}

export async function deleteService(managerId: number, id: number) {
  const row = await prisma.managerService.findFirst({
    where: { id, manager_id: managerId },
  });
  if (!row) {
    return false;
  }
  await prisma.managerService.delete({ where: { id } });
  return true;
}

export async function deleteJob(managerId: number, id: number) {
  const row = await prisma.managerJob.findFirst({
    where: { id, manager_id: managerId },
  });
  if (!row) {
    return false;
  }
  await prisma.managerJob.delete({ where: { id } });
  return true;
}
