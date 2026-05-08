"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreateReactionSchema,
  type CreateReactionInput,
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

export async function createReaction(
  input: CreateReactionInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_reaction_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreateReactionSchema.parse(input);

    const photo = await prisma.photo.findUnique({
      where: { id: validated.photoId },
    });

    if (!photo) {
      return { success: false, error: { code: 'NOT_FOUND', message: "写真が見つかりません" } };
    }

    const existing = await prisma.reaction.findUnique({
      where: {
        userId_photoId_type: {
          userId: session.user.id,
          photoId: validated.photoId,
          type: validated.type,
        },
      },
    });

    if (existing) {
      return { success: false, error: { code: 'CONFLICT', message: "既にこのリアクションをしています" } };
    }

    const reaction = await prisma.reaction.create({
      data: {
        userId: session.user.id,
        photoId: validated.photoId,
        type: validated.type,
      },
    });

    logger.info(
      { reactionId: reaction.id, userId: session.user.id, photoId: validated.photoId, type: validated.type },
      "Reaction created"
    );
    revalidatePath("/");
    revalidatePath(`/photos/${validated.photoId}`);

    return { success: true, data: { id: reaction.id } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create reaction");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "リアクションに失敗しました" } };
  }
}

export async function deleteReaction(photoId: string, type: string): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_reaction_delete", { photoId, type });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const reaction = await prisma.reaction.findUnique({
      where: {
        userId_photoId_type: {
          userId: session.user.id,
          photoId,
          type,
        },
      },
    });

    if (!reaction) {
      return { success: false, error: { code: 'NOT_FOUND', message: "リアクションが見つかりません" } };
    }

    await prisma.reaction.delete({
      where: {
        userId_photoId_type: {
          userId: session.user.id,
          photoId,
          type,
        },
      },
    });

    logger.info({ userId: session.user.id, photoId, type }, "Reaction deleted");
    revalidatePath("/");
    revalidatePath(`/photos/${photoId}`);

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, photoId, type }, "Failed to delete reaction");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "リアクションの削除に失敗しました" } };
  }
}
