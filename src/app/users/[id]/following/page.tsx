import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getUserById } from "@/features/user/server/user-actions";
import { getFollowing, countFollowing } from "@/features/social/server/follow-actions";
import { FollowListCard } from "@/features/user/components/FollowListCard";
import { parsePage } from "@/components/ui/pagination";

export const metadata = { title: "フォロー中" };

const USER_PAGE_SIZE = 20;

export default async function FollowingPage({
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

  const user = await getUserById(id);
  if (!user) notFound();

  const [following, total] = await Promise.all([
    getFollowing(id, {
      limit: USER_PAGE_SIZE,
      offset: (page - 1) * USER_PAGE_SIZE,
    }),
    countFollowing(id),
  ]);

  const baseHref = `/users/${id}/following`;

  return (
    <div className="container max-w-2xl py-8 space-y-4">
      <Link
        href={`/users/${id}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        {user.name ?? "プロフィール"} に戻る
      </Link>
      <FollowListCard
        title="フォロー中"
        users={following}
        emptyText="フォローしているユーザーがまだいません"
        total={total}
        currentPage={page}
        pageSize={USER_PAGE_SIZE}
        baseHref={baseHref}
      />
    </div>
  );
}
