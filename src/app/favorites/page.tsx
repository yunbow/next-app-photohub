import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FavoritesContent } from "@/features/favorites/components/FavoritesContent";
import { parsePage } from "@/components/ui/pagination";

export const metadata = { title: "お気に入り | PhotoHub" };

const PHOTO_PAGE_SIZE = 24;

export default async function FavoritesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const sp = await searchParams;
  const page = parsePage(sp.page);
  const where = { userId: session.user.id };

  const [likes, total] = await Promise.all([
    prisma.like.findMany({
      where,
      select: {
        id: true, createdAt: true,
        photo: {
          select: {
            id: true, caption: true, imageUrl: true, thumbnailUrl: true, createdAt: true,
            user: { select: { id: true, name: true, image: true } },
            _count: { select: { likes: true, comments: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
      take: PHOTO_PAGE_SIZE,
      skip: (page - 1) * PHOTO_PAGE_SIZE,
    }),
    prisma.like.count({ where }),
  ]);

  return (
    <div className="container max-w-4xl py-6">
      <FavoritesContent
        likes={likes}
        total={total}
        currentPage={page}
        pageSize={PHOTO_PAGE_SIZE}
        baseHref="/favorites"
      />
    </div>
  );
}
