"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  UpdateProfileSchema,
  type UpdateProfileInput,
} from "../schema/user-schema";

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

export async function updateProfile(
  input: UpdateProfileInput
): Promise<ActionResult> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_profile_update", {});
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = UpdateProfileSchema.parse(input);

    await prisma.user.update({
      where: { id: session.user.id },
      data: {
        ...(validated.name !== undefined && { name: validated.name }),
        ...(validated.bio !== undefined && { bio: validated.bio }),
        ...(validated.website !== undefined && { website: validated.website }),
        ...(validated.image !== undefined && { image: validated.image }),
      },
    });

    logger.info({ userId: session.user.id }, "Profile updated");
    revalidatePath("/settings");
    revalidatePath(`/users/${session.user.id}`);

    return { success: true, data: undefined };
  } catch (error) {
    logger.error({ error, input }, "Failed to update profile");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "プロフィールの更新に失敗しました" } };
  }
}

export async function getUserById(id: string) {
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        bio: true,
        website: true,
        createdAt: true,
        subscription: {
          select: { plan: true, status: true },
        },
        _count: {
          select: {
            photos: true,
            followers: true,
            following: true,
          },
        },
      },
    });

    return user;
  } catch (error) {
    logger.error({ error, userId: id }, "Failed to get user");
    return null;
  }
}

export async function getUserProfile(id: string) {
  try {
    const session = await getSession();

    const user = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        image: true,
        bio: true,
        website: true,
        createdAt: true,
        _count: {
          select: {
            photos: true,
            followers: true,
            following: true,
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    let isFollowing = false;
    if (session?.user?.id && session.user.id !== id) {
      const follow = await prisma.follow.findUnique({
        where: {
          followerId_followingId: {
            followerId: session.user.id,
            followingId: id,
          },
        },
      });
      isFollowing = !!follow;
    }

    return {
      ...user,
      isFollowing,
    };
  } catch (error) {
    logger.error({ error, userId: id }, "Failed to get user profile");
    return null;
  }
}
