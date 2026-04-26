import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AlbumsContent } from "@/features/album/components/AlbumsContent";

export const metadata = { title: "アルバム | PhotoHub" };

export default async function AlbumsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const photos = await prisma.photo.findMany({
    where: { userId: session.user.id },
    select: {
      id: true, caption: true, imageUrl: true, thumbnailUrl: true, location: true, createdAt: true,
      _count: { select: { likes: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="container max-w-4xl py-6">
      <AlbumsContent photos={photos} />
    </div>
  );
}
