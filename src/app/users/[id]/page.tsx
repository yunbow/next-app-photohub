import { redirect, notFound } from "next/navigation";
import { auth } from "@/lib/auth";
import { getUserProfile } from "@/features/user/server/user-actions";
import { ProfileContent } from "@/features/user/components/ProfileContent";

export const metadata = { title: "プロフィール" };

export default async function UserProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const user = await getUserProfile(id);
  if (!user) notFound();

  return (
    <div className="container max-w-2xl py-8">
      <ProfileContent
        user={user}
        isOwnProfile={session.user.id === user.id}
        currentUserId={session.user.id}
      />
    </div>
  );
}
