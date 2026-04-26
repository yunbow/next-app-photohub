import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserProfile } from "@/features/user/server/user-actions";
import { getPhotos, countPhotos } from "@/features/photo/server/photo-actions";
import { ProfileContent } from "@/features/user/components/ProfileContent";
import { UserPhotosCard } from "@/features/user/components/UserPhotosCard";
import { parsePage } from "@/components/ui/pagination";

export const metadata = { title: "プロフィール" };

const PHOTO_PAGE_SIZE = 24;

export default async function UserProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const { id } = await params;
  const sp = await searchParams;
  const page = parsePage(sp.page);
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [user, photos, total] = await Promise.all([
    getUserProfile(id),
    getPhotos({
      userId: id,
      limit: PHOTO_PAGE_SIZE,
      offset: (page - 1) * PHOTO_PAGE_SIZE,
    }),
    countPhotos({ userId: id }),
  ]);
  if (!user) notFound();

  return (
    <div className="container max-w-2xl py-8 space-y-6">
      <ProfileContent
        user={user}
        isOwnProfile={session.user.id === user.id}
        currentUserId={session.user.id}
      />
      <UserPhotosCard
        photos={photos}
        total={total}
        currentPage={page}
        pageSize={PHOTO_PAGE_SIZE}
        baseHref={`/users/${id}`}
      />
    </div>
  );
}
