"use client";

import { useState } from "react";
import Image from "next/image";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Pagination } from "@/components/ui/pagination";
import { PhotoDetailModal } from "@/features/photo/components/PhotoDetailModal";

type Photo = {
  id: string;
  caption: string | null;
  imageUrl: string;
  thumbnailUrl: string | null;
  _count: { likes: number; comments: number };
};

type Props = {
  photos: Photo[];
  total: number;
  currentPage: number;
  pageSize: number;
  /** Base path used to build pagination links (e.g. "/users/abc"). */
  baseHref: string;
};

export function UserPhotosCard({ photos, total, currentPage, pageSize, baseHref }: Props) {
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">投稿 ({total})</CardTitle>
      </CardHeader>
      <CardContent>
        {photos.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-6">
            投稿がまだありません
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2">
            {photos.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedPhotoId(p.id)}
                className="relative aspect-square rounded-lg overflow-hidden bg-muted group"
                aria-label={p.caption ?? "写真を開く"}
              >
                <Image
                  src={p.thumbnailUrl || p.imageUrl}
                  alt={p.caption || ""}
                  fill
                  className="object-cover"
                  unoptimized
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors" />
                <div className="absolute bottom-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity text-[10px] text-white bg-black/50 rounded px-1 py-0.5">
                  ♥ {p._count.likes} · 💬 {p._count.comments}
                </div>
              </button>
            ))}
          </div>
        )}
        <Pagination
          currentPage={currentPage}
          totalItems={total}
          pageSize={pageSize}
          buildHref={(p) => (p === 1 ? baseHref : `${baseHref}?page=${p}`)}
        />
      </CardContent>
      <PhotoDetailModal
        photoId={selectedPhotoId}
        onClose={() => setSelectedPhotoId(null)}
      />
    </Card>
  );
}
