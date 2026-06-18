import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

const CITIES = [
  { name: 'Moscow', region: 'Moscow', lat: 55.7558, lng: 37.6173 },
  { name: 'Saint Petersburg', region: 'Saint Petersburg', lat: 59.9311, lng: 30.3609 },
  { name: 'Kazan', region: 'Tatarstan', lat: 55.8304, lng: 49.0661 },
  { name: 'Sochi', region: 'Krasnodar Krai', lat: 43.6028, lng: 39.7342 },
  { name: 'Novosibirsk', region: 'Novosibirsk Oblast', lat: 55.0084, lng: 82.9357 },
];

async function main() {
  for (const c of CITIES) {
    await prisma.city.upsert({
      where: { name_region_countryCode: { name: c.name, region: c.region, countryCode: 'RU' } },
      create: { ...c, countryCode: 'RU' },
      update: {},
    });
  }

  const adminPass = await argon2.hash('Admin12345!', { type: argon2.argon2id });
  await prisma.user.upsert({
    where: { email: 'admin@events.local' },
    create: {
      email: 'admin@events.local',
      passwordHash: adminPass,
      displayName: 'Platform Admin',
      role: 'ADMIN',
      emailVerified: true,
      spokenLanguages: ['ENGLISH', 'RUSSIAN'],
    },
    update: { role: 'ADMIN' },
  });

  // eslint-disable-next-line no-console
  console.log('Seed complete: cities + admin user (admin@events.local / Admin12345!)');
}

main()
  .catch((e) => {
    // eslint-disable-next-line no-console
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
