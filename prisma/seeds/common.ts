import { PrismaClient } from "@prisma/client";

const TAGS = [
  "nature",
  "city",
  "portrait",
  "travel",
  "food",
  "architecture",
  "sunset",
  "street",
];

export async function seedCommon(prisma: PrismaClient): Promise<void> {
  for (const name of TAGS) {
    await prisma.tag.upsert({
      where: { name },
      update: {},
      create: { name },
    });
  }
  console.log(`  [common] upserted ${TAGS.length} tags`);
}
