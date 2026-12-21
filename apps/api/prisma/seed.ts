import * as fs from 'node:fs';
import * as path from 'node:path';
import { PrismaClient } from '@prisma/client';
import * as argon2 from 'argon2';

// Load apps/api/.env when running seed directly outside `prisma db seed`
const localEnvPath = path.resolve(__dirname, '..', '.env');
if (
  !process.env.DATABASE_URL &&
  fs.existsSync(localEnvPath) &&
  typeof process.loadEnvFile === 'function'
) {
  process.loadEnvFile(localEnvPath);
}

interface AdminAreaSeedRow {
  province: string;
  district: string;
  commune: string;
}

const prisma = new PrismaClient();

async function seedAdministrativeAreas() {
  const dataPath = path.join(__dirname, 'data', 'cambodia-admin-areas.json');
  const raw = fs.readFileSync(dataPath, 'utf-8');
  const rows = JSON.parse(raw) as AdminAreaSeedRow[];

  const result = await prisma.administrativeArea.createMany({
    data: rows,
    skipDuplicates: true,
  });

  console.log(
    `Administrative areas: loaded ${rows.length} entries (${result.count} newly inserted).`,
  );
}

async function seedInitialAdminUser() {
  const email = process.env.ADMIN_SEED_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_SEED_PASSWORD;

  if (!email || !password) {
    console.log(
      'Skipping admin seed: set ADMIN_SEED_EMAIL and ADMIN_SEED_PASSWORD to create an initial admin.',
    );
    return;
  }

  if (
    process.env.NODE_ENV === 'production' &&
    password === 'ChangeThisStrongAdminPassword123!'
  ) {
    throw new Error(
      'Refusing to seed placeholder admin password in production. Set a strong ADMIN_SEED_PASSWORD.',
    );
  }

  if (password.length < 12) {
    throw new Error('ADMIN_SEED_PASSWORD must be at least 12 characters long.');
  }

  const passwordHash = await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });

  await prisma.adminUser.upsert({
    where: { email },
    update: {},
    create: {
      email,
      passwordHash,
      role: 'SUPER_ADMIN',
    },
  });

  console.log(`Initial admin account ensured for ${email}.`);
}

async function main() {
  await seedAdministrativeAreas();
  await seedInitialAdminUser();
}

main()
  .catch((error) => {
    console.error('Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
