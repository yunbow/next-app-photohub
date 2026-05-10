import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhotosContent } from "@/features/photo/components/PhotosContent";
import { getUserPlan } from "@/lib/get-user-plan";
import { canUsePhotoEditor } from "@/lib/plan-features";
import { parsePage } from "@/components/ui/pagination";

export const metadata = { title: "写真 | PhotoHub" };

const PHOTO_PAGE_SIZE = 24;

export default async function PhotosPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const sp = await searchParams;
  const page = parsePage(sp.page);

  const where = { userId: session.user.id };
  const [photos, total, plan] = await Promise.all([
    prisma.photo.findMany({
      where,
      select: {
        id: true, caption: true, imageUrl: true, thumbnailUrl: true, visibility: true, location: true, createdAt: true,
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: "desc" },
      take: PHOTO_PAGE_SIZE,
      skip: (page - 1) * PHOTO_PAGE_SIZE,
    }),
    prisma.photo.count({ where }),
    getUserPlan(session.user.id),
  ]);

  return (
    <div className="container max-w-4xl py-6">
      <PhotosContent
        photos={photos}
        total={total}
        currentPage={page}
        pageSize={PHOTO_PAGE_SIZE}
        baseHref="/photos"
        isPremium={canUsePhotoEditor(plan)}
      />
    </div>
  );
}
