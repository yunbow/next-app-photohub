"use client";

import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Pagination } from "@/components/ui/pagination";
import { deleteLike } from "@/features/photo/server/like-actions";
import { toast } from "sonner";

type Like = {
  id: string; createdAt: Date;
  photo: {
    id: string; caption: string | null; imageUrl: string; thumbnailUrl: string | null; createdAt: Date;
    user: { id: string; name: string | null; image: string | null };
    _count: { likes: number; comments: number };
  };
};

type Props = {
  likes: Like[];
  total: number;
  currentPage: number;
  pageSize: number;
  baseHref: string;
};

export function FavoritesContent({ likes, total, currentPage, pageSize, baseHref }: Props) {
  const router = useRouter();

  const handleUnlike = async (photoId: string) => {
    const result = await deleteLike(photoId);
    if (result.success) { toast.success("いいねを取り消しました"); router.refresh(); }
    else { toast.error(result.error.message); }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">お気に入り</h1>
        <p className="text-sm text-muted-foreground">全 {total}枚</p>
      </div>

      {likes.length === 0 ? (
        <Card><CardContent className="pt-6 text-center text-muted-foreground">お気に入りの写真がまだありません</CardContent></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {likes.map((l) => (
            <div key={l.id} className="relative group">
              <div className="relative aspect-square rounded-lg overflow-hidden bg-muted">
                <Image src={l.photo.thumbnailUrl || l.photo.imageUrl} alt={l.photo.caption || ""} fill className="object-cover" unoptimized />
              </div>
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors rounded-lg flex flex-col justify-between p-2 opacity-0 group-hover:opacity-100">
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" className="h-6 px-2 text-xs bg-black/30 text-white border-white/30 hover:bg-black/50" onClick={() => handleUnlike(l.photo.id)}>♥ 取消</Button>
                </div>
                <div className="text-white text-xs">
                  <div className="flex items-center gap-1 mb-0.5">
                    <Avatar className="h-4 w-4"><AvatarImage src={l.photo.user.image || undefined} /><AvatarFallback className="text-[8px]">{l.photo.user.name?.[0] || "U"}</AvatarFallback></Avatar>
                    <span className="truncate">{l.photo.user.name || "名前未設定"}</span>
                  </div>
                  {l.photo.caption && <p className="truncate">{l.photo.caption}</p>}
                  <p>♥ {l.photo._count.likes} · 💬 {l.photo._count.comments}</p>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Pagination
        currentPage={currentPage}
        totalItems={total}
        pageSize={pageSize}
        buildHref={(p) => (p === 1 ? baseHref : `${baseHref}?page=${p}`)}
      />
    </div>
  );
}
