import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { PhotosContent } from "@/features/photo/components/PhotosContent";
import { getUserPlan } from "@/lib/get-user-plan";
import { canUsePhotoEditor } from "@/lib/plan-features";

export const metadata = { title: "写真 | PhotoHub" };

export default async function PhotosPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [photos, plan] = await Promise.all([
    prisma.photo.findMany({
      where: { userId: session.user.id },
      select: {
        id: true, caption: true, imageUrl: true, thumbnailUrl: true, visibility: true, location: true, createdAt: true,
        _count: { select: { likes: true, comments: true } },
      },
      orderBy: { createdAt: "desc" },
    }),
    getUserPlan(session.user.id),
  ]);

  return (
    <div className="container max-w-4xl py-6">
      <PhotosContent photos={photos} isPremium={canUsePhotoEditor(plan)} />
    </div>
  );
}
