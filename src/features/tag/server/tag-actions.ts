"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import {
  CreateTagSchema,
  SearchTagSchema,
  type CreateTagInput,
  type SearchTagInput,
} from "../schema/tag-schema";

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

export async function createTag(
  input: CreateTagInput
): Promise<ActionResult<{ id: string; name: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_tag_create", { input });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const validated = CreateTagSchema.parse(input);

    const existing = await prisma.tag.findUnique({
      where: { name: validated.name },
    });

    if (existing) {
      return { success: true, data: { id: existing.id, name: existing.name } };
    }

    const tag = await prisma.tag.create({
      data: {
        name: validated.name,
      },
    });

    logger.info({ tagId: tag.id, name: tag.name, userId: session.user.id }, "Tag created");

    return { success: true, data: { id: tag.id, name: tag.name } };
  } catch (error) {
    logger.error({ error, input }, "Failed to create tag");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "タグの作成に失敗しました" } };
  }
}

export async function getTags(limit?: number) {
  try {
    const tags = await prisma.tag.findMany({
      include: {
        _count: {
          select: {
            photos: true,
          },
        },
      },
      orderBy: {
        photos: {
          _count: "desc",
        },
      },
      take: limit || 50,
    });

    return tags;
  } catch (error) {
    logger.error({ error, limit }, "Failed to get tags");
    return [];
  }
}

export async function searchTags(input: SearchTagInput) {
  try {
    const validated = SearchTagSchema.parse(input);

    const tags = await prisma.tag.findMany({
      where: {
        name: {
          contains: validated.query,
        },
      },
      include: {
        _count: {
          select: {
            photos: true,
          },
        },
      },
      orderBy: {
        photos: {
          _count: "desc",
        },
      },
      take: 20,
    });

    return tags;
  } catch (error) {
    logger.error({ error, input }, "Failed to search tags");
    return [];
  }
}

export async function getTagById(id: string) {
  try {
    const tag = await prisma.tag.findUnique({
      where: { id },
      include: {
        _count: {
          select: {
            photos: true,
          },
        },
      },
    });

    return tag;
  } catch (error) {
    logger.error({ error, tagId: id }, "Failed to get tag");
    return null;
  }
}
