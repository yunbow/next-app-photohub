// .env → .env.local の順でロード（後勝ち）。tsx は .env を自動ロードしないため明示する。
for (const file of [".env", ".env.local"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    // ファイルが存在しない場合はスキップ
  }
}

import { PrismaClient } from "@prisma/client";
import { seedDev } from "./seeds/dev";
import { seedProd } from "./seeds/prod";

const prisma = new PrismaClient();

function resolveMode(): "dev" | "prod" {
  const rawMode = process.env.SEED_MODE;
  const nodeEnv = process.env.NODE_ENV;

  if (rawMode !== undefined) {
    if (rawMode !== "dev" && rawMode !== "prod") {
      throw new Error(
        `Invalid SEED_MODE: "${rawMode}". Must be "dev" or "prod".`,
      );
    }
    if (nodeEnv === "production" && rawMode === "dev") {
      throw new Error(
        'Cannot run dev seed in production (NODE_ENV=production with SEED_MODE=dev).',
      );
    }
    return rawMode;
  }

  // Implicit: derive from NODE_ENV, default to prod for safety
  return nodeEnv === "development" ? "dev" : "prod";
}

async function main() {
  const mode = resolveMode();
  console.log(`[seed] mode=${mode}`);

  if (mode === "prod") {
    await seedProd(prisma);
  } else {
    await seedDev(prisma);
  }

  console.log("[seed] done");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
