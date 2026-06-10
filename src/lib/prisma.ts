import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma?: PrismaClient };

const REQUIRED_MODELS = [
  'companyEmployee',
  'companyEmployeeProfile',
  'attendanceRecord',
  'substitution',
  'jobOffer',
  'managerEstablishment',
  'managerService',
  'managerJob',
  'agentMission',
  'agentNotification',
  'notificationDelivery',
] as const;

function isStalePrismaClient(client: PrismaClient): boolean {
  return REQUIRED_MODELS.some((model) => !(model in client));
}

function createPrismaClient(): PrismaClient {
  return new PrismaClient({
    log: ['query', 'error', 'warn'],
  });
}

function getPrismaClient(): PrismaClient {
  const existing = globalForPrisma.prisma;
  if (existing && !isStalePrismaClient(existing)) {
    return existing;
  }

  if (existing) {
    void existing.$disconnect();
  }

  const client = createPrismaClient();
  globalForPrisma.prisma = client;
  return client;
}

export const prisma = getPrismaClient();

// Graceful shutdown helpers to avoid leaked connections in long-running processes
async function shutdownPrisma(signal?: string) {
  try {
    console.log(`Prisma: disconnecting due to ${signal || 'shutdown'}`);
    await prisma.$disconnect();
    console.log('Prisma: disconnected');
  } catch (err) {
    console.error('Prisma disconnect error:', err);
  }
}

if (typeof process !== 'undefined') {
  process.once('SIGINT', () => {
    void shutdownPrisma('SIGINT').then(() => process.exit(0));
  });

  process.once('SIGTERM', () => {
    void shutdownPrisma('SIGTERM').then(() => process.exit(0));
  });

  process.once('SIGQUIT', () => {
    void shutdownPrisma('SIGQUIT').then(() => process.exit(0));
  });

  process.on('uncaughtException', (err) => {
    console.error('Uncaught Exception:', err);
    void shutdownPrisma('uncaughtException').then(() => process.exit(1));
  });

  process.on('unhandledRejection', (reason) => {
    console.error('Unhandled Rejection at:', reason);
    // don't exit immediately; log for investigation
  });
}
