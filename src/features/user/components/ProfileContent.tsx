"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslations } from "@/lib/i18n";
import { createFollow, deleteFollow } from "@/features/social/server/follow-actions";
import { toast } from "sonner";

type Props = {
  user: {
    id: string;
    username: string | null;
    name: string | null;
    image: string | null;
    email: string;
    createdAt: Date;
    isFollowing: boolean;
    _count: { photos: number; followers: number; following: number };
  };
  isOwnProfile: boolean;
  currentUserId: string;
};

function getImageUrl(src: string | null): string | undefined {
  if (!src) return undefined;
  if (src.startsWith("data:") || src.startsWith("http")) return src;
  if (src.startsWith("/uploads/")) return `/api/images${src.replace("/uploads/", "/")}`;
  return src;
}

export function ProfileContent({ user, isOwnProfile, currentUserId: _currentUserId }: Props) {
  const { t } = useTranslations();
  const [isPending, startTransition] = useTransition();
  const [following, setFollowing] = useState(user.isFollowing);
  const [followerCount, setFollowerCount] = useState(user._count.followers);

  const handleFollowToggle = () => {
    startTransition(async () => {
      if (following) {
        const result = await deleteFollow(user.id);
        if (result.success) {
          setFollowing(false);
          setFollowerCount((n) => n - 1);
        } else {
          toast.error(result.error.message);
        }
      } else {
        const result = await createFollow({ followingId: user.id });
        if (result.success) {
          setFollowing(true);
          setFollowerCount((n) => n + 1);
        } else {
          toast.error(result.error.message);
        }
      }
    });
  };

  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start gap-4 mb-4">
          <Avatar className="h-20 w-20 border-4 border-background">
            <AvatarImage src={getImageUrl(user.image)} />
            <AvatarFallback className="text-2xl">
              {user.name?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <h1 className="text-xl font-bold truncate">
              {user.name || t("common.nameNotSet")}
            </h1>
            {user.username && (
              <p className="text-sm text-muted-foreground">@{user.username}</p>
            )}
            <p className="text-sm text-muted-foreground mt-1">
              {t("profile.registeredAt")}
              {new Date(user.createdAt).toLocaleDateString()}
            </p>
          </div>
          {isOwnProfile ? (
            <Link href={`/users/${user.id}/edit`}>
              <Button variant="outline">{t("profile.editProfile")}</Button>
            </Link>
          ) : (
            <Button
              variant={following ? "outline" : "default"}
              onClick={handleFollowToggle}
              disabled={isPending}
            >
              {following ? "フォロー中" : "フォローする"}
            </Button>
          )}
        </div>

        {/* Follow stats */}
        <div className="flex gap-6 py-3 border-y mb-4">
          <div className="text-center">
            <p className="text-lg font-bold">{user._count.photos}</p>
            <p className="text-xs text-muted-foreground">投稿</p>
          </div>
          <Link
            href={`/users/${user.id}/followers`}
            className="text-center hover:opacity-80 transition-opacity"
          >
            <p className="text-lg font-bold">{followerCount}</p>
            <p className="text-xs text-muted-foreground">フォロワー</p>
          </Link>
          <Link
            href={`/users/${user.id}/following`}
            className="text-center hover:opacity-80 transition-opacity"
          >
            <p className="text-lg font-bold">{user._count.following}</p>
            <p className="text-xs text-muted-foreground">フォロー</p>
          </Link>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground w-32">{t("profile.email")}</span>
            <span className="text-sm">{user.email}</span>
          </div>
          {user.username && (
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground w-32">{t("profile.userId")}</span>
              <span className="text-sm">{user.username}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
