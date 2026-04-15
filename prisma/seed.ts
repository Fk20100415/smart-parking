// Seed script — creates P1..P100 and a default admin user.
// Run with: pnpm db:seed

import { PrismaClient, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const ZONES = ["A", "B", "C"] as const;

function zoneForIndex(i: number): string {
  // Split 100 spots roughly evenly across A/B/C
  if (i <= 34) return "A";
  if (i <= 67) return "B";
  return "C";
}

async function main() {
  // 1) Seed 100 parking spaces
  const spaces = Array.from({ length: 100 }, (_, idx) => {
    const n = idx + 1;
    return {
      id: `P${n}`,
      locationZone: zoneForIndex(n),
      isActive: true,
    };
  });

  for (const s of spaces) {
    await prisma.parkingSpace.upsert({
      where: { id: s.id },
      create: s,
      update: { locationZone: s.locationZone, isActive: s.isActive },
    });
  }
  console.log(`Seeded ${spaces.length} parking spaces (P1..P100).`);

  // 2) Seed a default admin user (idempotent)
  const adminUniversityId = process.env.SEED_ADMIN_ID ?? "admin";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD ?? "admin123";
  const adminName = process.env.SEED_ADMIN_NAME ?? "System Admin";

  const passwordHash = await bcrypt.hash(adminPassword, 10);

  await prisma.user.upsert({
    where: { universityId: adminUniversityId },
    create: {
      universityId: adminUniversityId,
      name: adminName,
      passwordHash,
      role: Role.ADMIN,
      paymentStatus: true,
    },
    update: {
      // Refresh password if the env var changes
      passwordHash,
      role: Role.ADMIN,
    },
  });
  console.log(
    `Admin ready — universityId="${adminUniversityId}" (password from SEED_ADMIN_PASSWORD, default "admin123").`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
