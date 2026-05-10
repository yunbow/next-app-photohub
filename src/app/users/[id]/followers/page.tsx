import Link from "next/link";
import { redirect, notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth } from "@/lib/auth";
import { getUserById } from "@/features/user/server/user-actions";
import { getFollowers, countFollowers } from "@/features/social/server/follow-actions";
import { FollowListCard } from "@/features/user/components/FollowListCard";
import { parsePage } from "@/components/ui/pagination";

export const metadata = { title: "フォロワー" };

const USER_PAGE_SIZE = 20;

export default async function FollowersPage({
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

  const [followers, total] = await Promise.all([
    getFollowers(id, {
      limit: USER_PAGE_SIZE,
      offset: (page - 1) * USER_PAGE_SIZE,
    }),
    countFollowers(id),
  ]);

  const baseHref = `/users/${id}/followers`;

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
        title="フォロワー"
        users={followers}
        emptyText="フォロワーがまだいません"
        total={total}
        currentPage={page}
        pageSize={USER_PAGE_SIZE}
        baseHref={baseHref}
      />
    </div>
  );
}
