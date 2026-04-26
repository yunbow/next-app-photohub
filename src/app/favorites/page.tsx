import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { FavoritesContent } from "@/features/favorites/components/FavoritesContent";

export const metadata = { title: "お気に入り | PhotoHub" };

export default async function FavoritesPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const likes = await prisma.like.findMany({
    where: { userId: session.user.id },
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
  });

  return (
    <div className="container max-w-4xl py-6">
      <FavoritesContent likes={likes} />
    </div>
  );
}
