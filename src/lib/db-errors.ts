import { Prisma } from '@prisma/client';

export function getDatabaseErrorMessage(error: unknown): string {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P1001' || error.code === 'P1000') {
      return 'The database is unavailable. Please start MySQL on localhost:3306 and try again.';
    }
    if (error.code === 'P2021' || error.code === 'P2022') {
      return 'The database schema is out of date. Run: npx prisma db push';
    }
  }

  if (error instanceof Prisma.PrismaClientInitializationError) {
    return 'Could not connect to the database. Check DATABASE_URL in .env and ensure MySQL is running.';
  }

  if (error instanceof Error) {
    if (
      error.message.includes("Can't reach database server") ||
      error.message.includes('ECONNREFUSED') ||
      error.message.includes('connect ETIMEDOUT')
    ) {
      return 'The database is unavailable. Please start MySQL on localhost:3306 and try again.';
    }
  }

  return 'A database error occurred. Please try again later.';
}

export function getDatabaseLoadErrorMessage(error: unknown): string {
  const message = getDatabaseErrorMessage(error);
  return message === 'A database error occurred. Please try again later.'
    ? 'Failed to load profile. Please try again later.'
    : message;
}
