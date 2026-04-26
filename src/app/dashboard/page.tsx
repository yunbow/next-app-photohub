import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HomeContent } from "@/features/home/components/HomeContent";
import { parsePage } from "@/components/ui/pagination";

export const metadata = { title: "ホーム | PhotoHub" };

const RECENT_PAGE_SIZE = 24;

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const sp = await searchParams;
  const page = parsePage(sp.page);

  const [photoCount, likeCount, recentPhotos, recentTotal, popularPhotos] = await Promise.all([
    prisma.photo.count({ where: { userId: session.user.id } }),
    prisma.like.count({ where: { userId: session.user.id } }),
    prisma.photo.findMany({
      where: { visibility: "public" },
      select: {
        id: true, caption: true, imageUrl: true, thumbnailUrl: true, createdAt: true,
        user: { select: { id: true, name: true, image: true } },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: "desc" },
      take: RECENT_PAGE_SIZE,
      skip: (page - 1) * RECENT_PAGE_SIZE,
    }),
    prisma.photo.count({ where: { visibility: "public" } }),
    prisma.photo.findMany({
      where: { visibility: "public" },
      select: {
        id: true, caption: true, imageUrl: true, thumbnailUrl: true,
        user: { select: { id: true, name: true, image: true } },
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { likes: { _count: "desc" } },
      take: 8,
    }),
  ]);

  return (
    <div className="container max-w-4xl py-6">
      <HomeContent
        userName={session.user.name || ""}
        photoCount={photoCount}
        likeCount={likeCount}
        recentPhotos={recentPhotos}
        recentTotal={recentTotal}
        currentPage={page}
        pageSize={RECENT_PAGE_SIZE}
        baseHref="/dashboard"
        popularPhotos={popularPhotos}
      />
    </div>
  );
}
