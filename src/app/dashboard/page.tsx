import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { HomeContent } from "@/features/home/components/HomeContent";

export const metadata = { title: "ホーム | PhotoHub" };

export default async function HomePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [photoCount, likeCount, recentPhotos, popularPhotos] = await Promise.all([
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
      take: 8,
    }),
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
        popularPhotos={popularPhotos}
      />
    </div>
  );
}
