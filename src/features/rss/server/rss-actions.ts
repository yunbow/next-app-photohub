"use server";

import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";

export async function generateRSSFeed(userId?: string): Promise<string> {
  try {
    const photos = await prisma.photo.findMany({
      where: {
        visibility: "public",
        ...(userId && { userId }),
      },
      include: {
        user: {
          select: {
            name: true,
            email: true,
          },
        },
        tags: {
          include: {
            tag: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    });

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const title = userId ? "PhotoHub - User Photos" : "PhotoHub - Latest Photos";
    const description = userId
      ? "Latest photos from a PhotoHub user"
      : "Latest public photos from PhotoHub";

    const rssItems = photos
      .map((photo: {
        id: string;
        caption: string | null;
        imageUrl: string;
        createdAt: Date;
        user: { name: string | null; email: string };
        tags: Array<{ tag: { name: string } }>;
      }) => {
        const pubDate = new Date(photo.createdAt).toUTCString();
        const tags = photo.tags.map((t: { tag: { name: string } }) => t.tag.name).join(", ");
        const caption = photo.caption || "No caption";

        return `
    <item>
      <title>${escapeXml(caption.substring(0, 100))}</title>
      <link>${baseUrl}/photos/${photo.id}</link>
      <guid>${baseUrl}/photos/${photo.id}</guid>
      <pubDate>${pubDate}</pubDate>
      <description><![CDATA[
        <img src="${baseUrl}${photo.imageUrl}" alt="${escapeXml(caption)}" />
        <p>${escapeXml(caption)}</p>
        ${tags ? `<p>Tags: ${escapeXml(tags)}</p>` : ""}
      ]]></description>
      <author>${escapeXml(photo.user.email || "")} (${escapeXml(photo.user.name || "Anonymous")})</author>
      ${tags ? `<category>${escapeXml(tags)}</category>` : ""}
    </item>`;
      })
      .join("\n");

    const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(title)}</title>
    <link>${baseUrl}</link>
    <description>${escapeXml(description)}</description>
    <language>ja</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
    <atom:link href="${baseUrl}/api/rss${userId ? `?userId=${userId}` : ""}" rel="self" type="application/rss+xml" />
    ${rssItems}
  </channel>
</rss>`;

    logger.info({ userId, photoCount: photos.length }, "RSS feed generated");
    return rss;
  } catch (error) {
    logger.error({ error, userId }, "Failed to generate RSS feed");
    return "";
  }
}

function escapeXml(unsafe: string): string {
  return unsafe
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}
