"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";

export async function deleteAccountAction(): Promise<ActionResult> {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    await prisma.user.delete({
      where: { id: session.user.id },
    });

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error }, "Delete account error");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "アカウントの削除に失敗しました" } };
  }
}
