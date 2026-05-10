"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Pagination } from "@/components/ui/pagination";
import { PhotoDetailModal } from "@/features/photo/components/PhotoDetailModal";

type Photo = {
  id: string; caption: string | null; imageUrl: string; thumbnailUrl: string | null; createdAt?: Date;
  user: { id: string; name: string | null; image: string | null };
  _count: { likes: number; comments: number };
};

function PhotoCard({ photo, onClick }: { photo: Photo; onClick: () => void }) {
  return (
    <div
      className="relative group aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer"
      onClick={onClick}
    >
      <Image
        src={photo.thumbnailUrl || photo.imageUrl}
        alt={photo.caption || ""}
        fill
        className="object-cover"
        unoptimized
      />

      {/* Hover overlay */}
      <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors pointer-events-none" />
      <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <p className="text-white text-xs bg-black/50 rounded px-1.5 py-0.5">
          ♥ {photo._count.likes} · 💬 {photo._count.comments}
        </p>
      </div>

      {/* Always-visible user bar */}
      <div className="absolute bottom-0 left-0 right-0 px-2 py-1.5 bg-gradient-to-t from-black/70 to-transparent">
        <Link
          href={`/users/${photo.user.id}`}
          className="flex items-center gap-1.5 hover:opacity-80 transition-opacity"
          onClick={(e) => e.stopPropagation()}
        >
          <Avatar className="h-4 w-4 shrink-0">
            <AvatarImage src={photo.user.image || undefined} />
            <AvatarFallback className="text-[8px]">
              {photo.user.name?.[0]?.toUpperCase() || "U"}
            </AvatarFallback>
          </Avatar>
          <span className="text-white text-xs font-medium truncate">
            {photo.user.name || "Unknown"}
          </span>
        </Link>
      </div>
    </div>
  );
}

export function HomeContent({
  userName,
  photoCount,
  likeCount,
  recentPhotos,
  recentTotal,
  currentPage,
  pageSize,
  baseHref,
  popularPhotos,
}: {
  userName: string;
  photoCount: number;
  likeCount: number;
  recentPhotos: Photo[];
  recentTotal: number;
  currentPage: number;
  pageSize: number;
  baseHref: string;
  popularPhotos: Photo[];
}) {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">おかえりなさい、{userName || "ゲスト"}さん</h1>
        <p className="text-muted-foreground">写真を撮って共有しましょう</p>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">マイ写真</CardTitle>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold">{photoCount}</p></CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">いいね</CardTitle>
          </CardHeader>
          <CardContent><p className="text-2xl font-bold">{likeCount}</p></CardContent>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/photos"><Button>マイ写真</Button></Link>
        <Link href="/albums"><Button variant="outline">アルバム</Button></Link>
        <Link href="/favorites"><Button variant="outline">お気に入り</Button></Link>
      </div>

      {recentPhotos.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">新着写真</h2>
            <p className="text-xs text-muted-foreground">全 {recentTotal}枚</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {recentPhotos.map((p) => (
              <PhotoCard key={p.id} photo={p} onClick={() => setSelectedPhotoId(p.id)} />
            ))}
          </div>
          <Pagination
            currentPage={currentPage}
            totalItems={recentTotal}
            pageSize={pageSize}
            buildHref={(p) => (p === 1 ? baseHref : `${baseHref}?page=${p}`)}
          />
        </div>
      )}

      {popularPhotos.length > 0 && currentPage === 1 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">人気の写真</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {popularPhotos.map((p) => (
              <PhotoCard key={p.id} photo={p} onClick={() => setSelectedPhotoId(p.id)} />
            ))}
          </div>
        </div>
      )}

      <PhotoDetailModal
        photoId={selectedPhotoId}
        onClose={() => setSelectedPhotoId(null)}
      />
    </div>
  );
}
