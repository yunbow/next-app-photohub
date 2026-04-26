"use client";

import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

type Photo = {
  id: string; caption: string | null; imageUrl: string; thumbnailUrl: string | null; createdAt?: Date;
  user: { id: string; name: string | null; image: string | null };
  _count: { likes: number; comments: number };
};

export function HomeContent({ userName, photoCount, likeCount, recentPhotos, popularPhotos }: {
  userName: string; photoCount: number; likeCount: number; recentPhotos: Photo[]; popularPhotos: Photo[];
}) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">おかえりなさい、{userName || "ゲスト"}さん</h1>
        <p className="text-muted-foreground">写真を撮って共有しましょう</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">マイ写真</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{photoCount}</p></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-sm text-muted-foreground">いいね</CardTitle></CardHeader><CardContent><p className="text-2xl font-bold">{likeCount}</p></CardContent></Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/photos"><Button>マイ写真</Button></Link>
        <Link href="/albums"><Button variant="outline">アルバム</Button></Link>
        <Link href="/favorites"><Button variant="outline">お気に入り</Button></Link>
      </div>

      {recentPhotos.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">新着写真</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {recentPhotos.map((p) => (
              <div key={p.id} className="relative group aspect-square rounded-lg overflow-hidden bg-muted">
                <img src={p.thumbnailUrl || p.imageUrl} alt={p.caption || ""} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end p-2 opacity-0 group-hover:opacity-100">
                  <div className="text-white text-xs">
                    <p className="truncate">{p.caption || ""}</p>
                    <p>♥ {p._count.likes} · 💬 {p._count.comments}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {popularPhotos.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">人気の写真</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {popularPhotos.map((p) => (
              <div key={p.id} className="relative group aspect-square rounded-lg overflow-hidden bg-muted">
                <img src={p.thumbnailUrl || p.imageUrl} alt={p.caption || ""} className="w-full h-full object-cover" />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end p-2 opacity-0 group-hover:opacity-100">
                  <div className="text-white text-xs">
                    <div className="flex items-center gap-1">
                      <Avatar className="h-4 w-4"><AvatarImage src={p.user.image || undefined} /><AvatarFallback className="text-[8px]">{p.user.name?.[0] || "U"}</AvatarFallback></Avatar>
                      <span className="truncate">{p.user.name}</span>
                    </div>
                    <p>♥ {p._count.likes}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
