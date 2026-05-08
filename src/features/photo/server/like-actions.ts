"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreateLikeSchema,
  type CreateLikeInput,
} from "../schema/photo-schema";

function logSecurityEvent(event: string, details: Record<string, unknown>) {
  logger.warn({ event, ...details }, "Security event");
}

async function getSession() {
  try {
    return await auth();
  } catch (error) {
    logger.error({ err: error }, "Error getting session");
    return null;
  }
}

export async function createLike(
  input: CreateLikeInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_like_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreateLikeSchema.parse(input);

    // Check if photo exists
    const photo = await prisma.photo.findUnique({
      where: { id: validated.photoId },
    });

    if (!photo) {
      return { success: false, error: { code: 'NOT_FOUND', message: "写真が見つかりません" } };
    }

    // Check if already liked
    const existing = await prisma.like.findUnique({
      where: {
        userId_photoId: {
          userId: session.user.id,
          photoId: validated.photoId,
        },
      },
    });

    if (existing) {
      return { success: false, error: { code: 'CONFLICT', message: "既にいいねしています" } };
    }

    const like = await prisma.like.create({
      data: {
        userId: session.user.id,
        photoId: validated.photoId,
      },
    });

    logger.info(
      { likeId: like.id, userId: session.user.id, photoId: validated.photoId },
      "Like created"
    );
    revalidatePath("/");
    revalidatePath(`/photos/${validated.photoId}`);

    return { success: true, data: { id: like.id } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create like");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "いいねに失敗しました" } };
  }
}

export async function deleteLike(photoId: string): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_like_delete", { photoId });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    // IDOR protection: Only delete own like
    const like = await prisma.like.findUnique({
      where: {
        userId_photoId: {
          userId: session.user.id,
          photoId,
        },
      },
    });

    if (!like) {
      return { success: false, error: { code: 'NOT_FOUND', message: "いいねが見つかりません" } };
    }

    await prisma.like.delete({
      where: {
        userId_photoId: {
          userId: session.user.id,
          photoId,
        },
      },
    });

    logger.info({ userId: session.user.id, photoId }, "Like deleted");
    revalidatePath("/");
    revalidatePath(`/photos/${photoId}`);

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, photoId }, "Failed to delete like");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "いいねの削除に失敗しました" } };
  }
}
