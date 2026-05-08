"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreateCommentSchema,
  type CreateCommentInput,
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

export async function createComment(
  input: CreateCommentInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_comment_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreateCommentSchema.parse(input);

    // Check if photo exists
    const photo = await prisma.photo.findUnique({
      where: { id: validated.photoId },
    });

    if (!photo) {
      return { success: false, error: { code: 'NOT_FOUND', message: "写真が見つかりません" } };
    }

    // Check if parent comment exists (if provided)
    if (validated.parentId) {
      const parentComment = await prisma.comment.findUnique({
        where: { id: validated.parentId },
      });

      if (!parentComment || parentComment.photoId !== validated.photoId) {
        return { success: false, error: { code: 'NOT_FOUND', message: "親コメントが見つかりません" } };
      }
    }

    const comment = await prisma.comment.create({
      data: {
        content: validated.content,
        userId: session.user.id,
        photoId: validated.photoId,
        parentId: validated.parentId || null,
      },
    });

    logger.info(
      { commentId: comment.id, userId: session.user.id, photoId: validated.photoId },
      "Comment created"
    );
    revalidatePath("/");
    revalidatePath(`/photos/${validated.photoId}`);

    return { success: true, data: { id: comment.id } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create comment");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "コメントの投稿に失敗しました" } };
  }
}

export async function deleteComment(id: string): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_comment_delete", { commentId: id });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    // IDOR protection: Check ownership
    const comment = await prisma.comment.findUnique({
      where: { id },
    });

    if (!comment) {
      return { success: false, error: { code: 'NOT_FOUND', message: "コメントが見つかりません" } };
    }

    if (comment.userId !== session.user.id) {
      logSecurityEvent("unauthorized_comment_delete_attempt", {
        commentId: id,
        userId: session.user.id,
        ownerId: comment.userId,
      });
      return { success: false, error: { code: 'FORBIDDEN', message: "このコメントを削除する権限がありません" } };
    }

    await prisma.comment.delete({
      where: { id },
    });

    logger.info({ commentId: id, userId: session.user.id }, "Comment deleted");
    revalidatePath("/");
    revalidatePath(`/photos/${comment.photoId}`);

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, commentId: id }, "Failed to delete comment");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "コメントの削除に失敗しました" } };
  }
}
