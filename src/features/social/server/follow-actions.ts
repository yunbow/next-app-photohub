"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreateFollowSchema,
  type CreateFollowInput,
} from "../schema/follow-schema";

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

export async function createFollow(
  input: CreateFollowInput
): Promise<ActionResult<{ id: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_follow_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreateFollowSchema.parse(input);

    if (validated.followingId === session.user.id) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "自分自身をフォローすることはできません" } };
    }

    const targetUser = await prisma.user.findUnique({
      where: { id: validated.followingId },
    });

    if (!targetUser) {
      return { success: false, error: { code: 'NOT_FOUND', message: "ユーザーが見つかりません" } };
    }

    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: session.user.id,
          followingId: validated.followingId,
        },
      },
    });

    if (existing) {
      return { success: false, error: { code: 'CONFLICT', message: "既にフォローしています" } };
    }

    const follow = await prisma.follow.create({
      data: {
        followerId: session.user.id,
        followingId: validated.followingId,
      },
    });

    logger.info(
      { followId: follow.id, followerId: session.user.id, followingId: validated.followingId },
      "Follow created"
    );
    revalidatePath("/");
    revalidatePath(`/users/${validated.followingId}`);

    return { success: true, data: { id: follow.id } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create follow");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "フォローに失敗しました" } };
  }
}

export async function deleteFollow(followingId: string): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_follow_delete", { followingId });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: session.user.id,
          followingId,
        },
      },
    });

    if (!follow) {
      return { success: false, error: { code: 'NOT_FOUND', message: "フォロー関係が見つかりません" } };
    }

    await prisma.follow.delete({
      where: {
        followerId_followingId: {
          followerId: session.user.id,
          followingId,
        },
      },
    });

    logger.info({ followerId: session.user.id, followingId }, "Follow deleted");
    revalidatePath("/");
    revalidatePath(`/users/${followingId}`);

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, followingId }, "Failed to delete follow");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "フォロー解除に失敗しました" } };
  }
}

type FollowUser = {
  id: string;
  name: string | null;
  email: string;
  image: string | null;
  bio: string | null;
};

export async function getFollowers(
  userId: string,
  opts?: { limit?: number; offset?: number },
): Promise<FollowUser[]> {
  try {
    const followers = await prisma.follow.findMany({
      where: { followingId: userId },
      include: {
        follower: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            bio: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      ...(opts?.limit !== undefined && { take: opts.limit }),
      ...(opts?.offset !== undefined && { skip: opts.offset }),
    });

    return followers.map((f: { follower: FollowUser }) => f.follower);
  } catch (error) {
    logger.error({ error, userId }, "Failed to get followers");
    return [];
  }
}

export async function countFollowers(userId: string): Promise<number> {
  try {
    return await prisma.follow.count({ where: { followingId: userId } });
  } catch (error) {
    logger.error({ error, userId }, "Failed to count followers");
    return 0;
  }
}

export async function getFollowing(
  userId: string,
  opts?: { limit?: number; offset?: number },
): Promise<FollowUser[]> {
  try {
    const following = await prisma.follow.findMany({
      where: { followerId: userId },
      include: {
        following: {
          select: {
            id: true,
            name: true,
            email: true,
            image: true,
            bio: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      ...(opts?.limit !== undefined && { take: opts.limit }),
      ...(opts?.offset !== undefined && { skip: opts.offset }),
    });

    return following.map((f: { following: FollowUser }) => f.following);
  } catch (error) {
    logger.error({ error, userId }, "Failed to get following");
    return [];
  }
}

export async function countFollowing(userId: string): Promise<number> {
  try {
    return await prisma.follow.count({ where: { followerId: userId } });
  } catch (error) {
    logger.error({ error, userId }, "Failed to count following");
    return 0;
  }
}

export async function isFollowing(followerId: string, followingId: string): Promise<boolean> {
  try {
    const follow = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId,
          followingId,
        },
      },
    });

    return !!follow;
  } catch (error) {
    logger.error({ error, followerId, followingId }, "Failed to check follow status");
    return false;
  }
}
