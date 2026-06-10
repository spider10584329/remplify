import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const tinyPng =
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function main() {
  const user = await prisma.user.findFirst();
  if (!user) {
    console.log('No users in database');
    return;
  }

  console.log('Testing upsert for user', user.id, user.username);

  try {
    await prisma.agentProfile.upsert({
      where: { user_id: user.id },
      create: {
        user_id: user.id,
        avatar_base64: tinyPng,
        avatar_mime_type: 'image/png',
        situation: 'temporary_worker',
        has_degree: true,
      },
      update: {
        avatar_base64: tinyPng,
        avatar_mime_type: 'image/png',
      },
    });
    console.log('Upsert OK');
  } catch (err) {
    console.error('Upsert failed:', err);
  }
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
