import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const profiles = await prisma.agentProfile.findMany({
    select: {
      user_id: true,
      first_name: true,
      last_name: true,
      avatar_mime_type: true,
      avatar_base64: true,
    },
  });

  for (const p of profiles) {
    const len = p.avatar_base64?.length ?? 0;
    console.log(
      `user_id=${p.user_id} name=${p.first_name} ${p.last_name} mime=${p.avatar_mime_type} base64_len=${len}`
    );
  }

  const users = await prisma.user.findMany({ select: { id: true, username: true } });
  console.log('users:', users);
}

main()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
