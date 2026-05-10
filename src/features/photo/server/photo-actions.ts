"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreatePhotoSchema,
  UpdatePhotoSchema,
  type CreatePhotoInput,
  type UpdatePhotoInput,
} from "../schema/photo-schema";
import { getUserPlan } from "@/lib/get-user-plan";
import { canUseNonPublicVisibility, getMonthlyPhotoLimit } from "@/lib/plan-features";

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

export async function createPhoto(
  input: CreatePhotoInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_photo_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreatePhotoSchema.parse(input);

    const plan = await getUserPlan(session.user.id);

    // 月間アップロード上限チェック
    const limit = getMonthlyPhotoLimit(plan);
    if (limit !== null) {
      const startOfMonth = new Date();
      startOfMonth.setDate(1);
      startOfMonth.setHours(0, 0, 0, 0);
      const monthlyCount = await prisma.photo.count({
        where: { userId: session.user.id, createdAt: { gte: startOfMonth } },
      });
      if (monthlyCount >= limit) {
        return {
          success: false,
          error: { code: 'FORBIDDEN', message: `月間アップロード上限（${limit}枚）に達しました。プランをアップグレードしてください。` },
        };
      }
    }

    // 公開設定の制限: Freeプランはパブリックのみ
    const visibility =
      !canUseNonPublicVisibility(plan) ? "public" : validated.visibility;

    const photo = await prisma.photo.create({
      data: {
        caption: validated.caption || null,
        imageUrl: validated.imageUrl,
        thumbnailUrl: validated.thumbnailUrl || null,
        width: validated.width || null,
        height: validated.height || null,
        latitude: validated.latitude || null,
        longitude: validated.longitude || null,
        location: validated.location || null,
        visibility,
        userId: session.user.id,
        ...(validated.tagIds && validated.tagIds.length > 0 && {
          tags: {
            create: validated.tagIds.map((tagId: string) => ({
              tag: { connect: { id: tagId } },
            })),
          },
        }),
      },
    });

    logger.info({ photoId: photo.id, userId: session.user.id }, "Photo created");
    revalidatePath("/");
    revalidatePath("/photos");

    return { success: true, data: { id: photo.id } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create photo");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "写真の投稿に失敗しました" } };
  }
}

export async function updatePhoto(input: UpdatePhotoInput): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_photo_update", { photoId: input.id });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = UpdatePhotoSchema.parse(input);

    // IDOR protection: Check ownership
    const photo = await prisma.photo.findUnique({
      where: { id: validated.id },
    });

    if (!photo) {
      return { success: false, error: { code: 'NOT_FOUND', message: "写真が見つかりません" } };
    }

    if (photo.userId !== session.user.id) {
      logSecurityEvent("unauthorized_photo_update_attempt", {
        photoId: validated.id,
        userId: session.user.id,
        ownerId: photo.userId,
      });
      return { success: false, error: { code: 'FORBIDDEN', message: "この写真を更新する権限がありません" } };
    }

    // 公開設定の制限: Freeプランはパブリックのみ
    if (validated.visibility && validated.visibility !== "public") {
      const plan = await getUserPlan(session.user.id);
      if (!canUseNonPublicVisibility(plan)) {
        return {
          success: false,
          error: { code: 'FORBIDDEN', message: "フォロワー限定・非公開設定はBasic以上のプランで利用できます。" },
        };
      }
    }

    await prisma.photo.update({
      where: { id: validated.id },
      data: {
        ...(validated.caption !== undefined && { caption: validated.caption }),
        ...(validated.latitude !== undefined && { latitude: validated.latitude }),
        ...(validated.longitude !== undefined && { longitude: validated.longitude }),
        ...(validated.location !== undefined && { location: validated.location }),
        ...(validated.visibility && { visibility: validated.visibility }),
        ...(validated.tagIds !== undefined && {
          tags: {
            deleteMany: {},
            create: validated.tagIds.map((tagId: string) => ({
              tag: { connect: { id: tagId } },
            })),
          },
        }),
      },
    });

    logger.info({ photoId: validated.id, userId: session.user.id }, "Photo updated");
    revalidatePath("/");
    revalidatePath("/photos");
    revalidatePath(`/photos/${validated.id}`);

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, input }, "Failed to update photo");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "写真の更新に失敗しました" } };
  }
}

export async function deletePhoto(id: string): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_photo_delete", { photoId: id });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    // IDOR protection: Check ownership
    const photo = await prisma.photo.findUnique({
      where: { id },
    });

    if (!photo) {
      return { success: false, error: { code: 'NOT_FOUND', message: "写真が見つかりません" } };
    }

    if (photo.userId !== session.user.id) {
      logSecurityEvent("unauthorized_photo_delete_attempt", {
        photoId: id,
        userId: session.user.id,
        ownerId: photo.userId,
      });
      return { success: false, error: { code: 'FORBIDDEN', message: "この写真を削除する権限がありません" } };
    }

    await prisma.photo.delete({
      where: { id },
    });

    logger.info({ photoId: id, userId: session.user.id }, "Photo deleted");
    revalidatePath("/");
    revalidatePath("/photos");

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, photoId: id }, "Failed to delete photo");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "写真の削除に失敗しました" } };
  }
}

export async function getPhotoById(id: string) {
  try {
    const session = await getSession();

    const photo = await prisma.photo.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        _count: {
          select: {
            comments: true,
            likes: true,
            reactions: true,
          },
        },
      },
    });

    if (!photo) {
      return null;
    }

    // Check visibility
    if (photo.visibility === "private" && photo.userId !== session?.user?.id) {
      return null;
    }

    if (photo.visibility === "followers" && photo.userId !== session?.user?.id) {
      // Check if user is following
      if (!session?.user?.id) {
        return null;
      }

      const isFollowing = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: session.user.id,
            followingId: photo.userId,
          },
        },
      });

      if (!isFollowing) {
        return null;
      }
    }

    return photo;
  } catch (error) {
    logger.error({ error, photoId: id }, "Failed to get photo");
    return null;
  }
}

export async function getPhotoDetail(photoId: string) {
  try {
    const session = await getSession();

    const photo = await prisma.photo.findUnique({
      where: { id: photoId },
      select: {
        id: true,
        caption: true,
        imageUrl: true,
        location: true,
        createdAt: true,
        visibility: true,
        user: {
          select: { id: true, name: true, image: true, username: true },
        },
        tags: {
          select: { tag: { select: { id: true, name: true } } },
        },
        _count: { select: { likes: true, comments: true } },
        comments: {
          where: { parentId: null },
          select: {
            id: true,
            content: true,
            createdAt: true,
            user: { select: { id: true, name: true, image: true } },
          },
          orderBy: { createdAt: "asc" },
          take: 50,
        },
      },
    });

    if (!photo) return null;

    if (photo.visibility === "private" && photo.user.id !== session?.user?.id) {
      return null;
    }

    let isLiked = false;
    if (session?.user?.id) {
      const like = await prisma.like.findUnique({
        where: {
          userId_photoId: { userId: session.user.id, photoId },
        },
      });
      isLiked = !!like;
    }

    return { ...photo, isLiked };
  } catch (error) {
    logger.error({ error, photoId }, "Failed to get photo detail");
    return null;
  }
}

type GetPhotosParams = {
  userId?: string;
  tagId?: string;
  visibility?: string;
  limit?: number;
  offset?: number;
};

async function buildPhotoWhere(params?: GetPhotosParams) {
  const session = await getSession();
  return {
    OR: [
      { visibility: "public" },
      ...(session?.user?.id ? [{ userId: session.user.id }] : []),
    ],
    ...(params?.userId && { userId: params.userId }),
    ...(params?.tagId && {
      tags: { some: { tagId: params.tagId } },
    }),
  };
}

export async function countPhotos(params?: GetPhotosParams): Promise<number> {
  try {
    const where = await buildPhotoWhere(params);
    return await prisma.photo.count({ where });
  } catch (error) {
    logger.error({ error, params }, "Failed to count photos");
    return 0;
  }
}

export async function getPhotos(params?: GetPhotosParams) {
  try {
    const where = await buildPhotoWhere(params);

    const photos = await prisma.photo.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
        _count: {
          select: {
            comments: true,
            likes: true,
            reactions: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: params?.limit || 20,
      skip: params?.offset || 0,
    });

    return photos;
  } catch (error) {
    logger.error({ error, params }, "Failed to get photos");
    return [];
  }
}
