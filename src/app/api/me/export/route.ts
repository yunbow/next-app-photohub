import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * GDPR Article 20 — Right to data portability.
 *
 * Returns the authenticated user's own content in a single structured JSON
 * document, served as an attachment download. The caller only gets their
 * own rows — there is no admin mode, and the handler refuses unauthenticated
 * requests with 401.
 *
 * What we include:
 *   - A `gdpr` metadata block identifying the article, export time, and
 *     schema version so consumers (and future us) can migrate the shape.
 *   - A user-profile subset — id / name / email / createdAt.
 *   - Every user-authored resource family: photos, comments, likes,
 *     reactions.
 *
 * What we exclude on purpose:
 *   - NextAuth `Account` / `Session` rows.
 *   - Image **binary data** — the export carries only the metadata
 *     (caption, tags, dimensions, URL path). The user can download the
 *     files separately from the URLs; inlining them as base64 would
 *     balloon the export to tens of megabytes for a typical account.
 *
 * Cap per-model at 5000 rows.
 */
const MAX_ROWS_PER_MODEL = 5000;
const SCHEMA_VERSION = "1";

export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  const userId = session.user.id;

  const [user, photos, comments, likes, reactions] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        username: true,
        name: true,
        email: true,
        image: true,
        bio: true,
        createdAt: true,
      },
    }),
    prisma.photo.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS_PER_MODEL,
    }),
    prisma.comment.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS_PER_MODEL,
    }),
    prisma.like.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS_PER_MODEL,
    }),
    prisma.reaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: MAX_ROWS_PER_MODEL,
    }),
  ]);

  if (!user) {
    return Response.json({ error: "User not found" }, { status: 404 });
  }

  const body = {
    gdpr: {
      article: "GDPR Article 20 — Right to data portability",
      exportedAt: new Date().toISOString(),
      format: "application/json",
      schemaVersion: SCHEMA_VERSION,
      app: "next-app-photohub",
    },
    user,
    photos,
    comments,
    likes,
    reactions,
  };

  const date = new Date().toISOString().slice(0, 10);
  const filename = `next-app-photohub-export-${userId}-${date}.json`;

  return new Response(JSON.stringify(body, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}
