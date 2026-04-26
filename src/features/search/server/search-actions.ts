"use server";

import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import {
  SearchPhotosSchema,
  SearchUsersSchema,
  type SearchPhotosInput,
  type SearchUsersInput,
} from "../schema/search-schema";

async function getSession() {
  try {
    return await auth();
  } catch (error) {
    logger.error({ err: error }, "Error getting session");
    return null;
  }
}

export async function searchPhotos(input: SearchPhotosInput) {
  try {
    const session = await getSession();
    const validated = SearchPhotosSchema.parse(input);

    const orderBy =
      validated.sortBy === "popular"
        ? { likes: { _count: "desc" as const } }
        : validated.sortBy === "oldest"
          ? { createdAt: "asc" as const }
          : { createdAt: "desc" as const };

    const photos = await prisma.photo.findMany({
      where: {
        AND: [
          {
            OR: [
              { visibility: "public" },
              ...(session?.user?.id ? [{ userId: session.user.id }] : []),
            ],
          },
          ...(validated.query
            ? [
                {
                  OR: [
                    { caption: { contains: validated.query } },
                    { location: { contains: validated.query } },
                    {
                      tags: {
                        some: {
                          tag: {
                            name: { contains: validated.query },
                          },
                        },
                      },
                    },
                  ],
                },
              ]
            : []),
          ...(validated.userId ? [{ userId: validated.userId }] : []),
          ...(validated.tagId
            ? [
                {
                  tags: {
                    some: {
                      tagId: validated.tagId,
                    },
                  },
                },
              ]
            : []),
        ],
      },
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
      orderBy,
      take: validated.limit,
      skip: validated.offset,
    });

    return photos;
  } catch (error) {
    logger.error({ error, input }, "Failed to search photos");
    return [];
  }
}

export async function searchUsers(input: SearchUsersInput) {
  try {
    const validated = SearchUsersSchema.parse(input);

    const users = await prisma.user.findMany({
      where: {
        OR: [
          { name: { contains: validated.query } },
          { email: { contains: validated.query } },
          { bio: { contains: validated.query } },
        ],
      },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        bio: true,
        website: true,
        _count: {
          select: {
            photos: true,
            followers: true,
            following: true,
          },
        },
      },
      take: validated.limit,
      skip: validated.offset,
    });

    return users;
  } catch (error) {
    logger.error({ error, input }, "Failed to search users");
    return [];
  }
}
