"use client";

import { useState } from "react";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Pagination } from "@/components/ui/pagination";

const ALBUM_PHOTO_PAGE_SIZE = 24;

type Photo = {
  id: string; caption: string | null; imageUrl: string; thumbnailUrl: string | null; location: string | null; createdAt: Date;
  _count: { likes: number };
};

type Album = { label: string; photos: Photo[]; coverUrl: string };

function groupByMonth(photos: Photo[]): Album[] {
  const groups: Record<string, Photo[]> = {};
  photos.forEach((p) => {
    const d = new Date(p.createdAt);
    const key = `${d.getFullYear()}年${d.getMonth() + 1}月`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });
  return Object.entries(groups).map(([label, photos]) => ({
    label,
    photos,
    coverUrl: photos[0].thumbnailUrl || photos[0].imageUrl,
  }));
}

function groupByLocation(photos: Photo[]): Album[] {
  const groups: Record<string, Photo[]> = {};
  photos.forEach((p) => {
    const key = p.location || "場所なし";
    if (!groups[key]) groups[key] = [];
    groups[key].push(p);
  });
  return Object.entries(groups).map(([label, photos]) => ({
    label,
    photos,
    coverUrl: photos[0].thumbnailUrl || photos[0].imageUrl,
  }));
}

type GroupBy = "month" | "location";

export function AlbumsContent({ photos }: { photos: Photo[] }) {
  const [groupBy, setGroupBy] = useState<GroupBy>("month");
  const [selectedAlbum, setSelectedAlbum] = useState<Album | null>(null);
  const [albumPage, setAlbumPage] = useState(1);

  const albums = groupBy === "month" ? groupByMonth(photos) : groupByLocation(photos);

  const handleSelectAlbum = (a: Album) => {
    setSelectedAlbum(a);
    setAlbumPage(1);
  };

  if (selectedAlbum) {
    const start = (albumPage - 1) * ALBUM_PHOTO_PAGE_SIZE;
    const visiblePhotos = selectedAlbum.photos.slice(start, start + ALBUM_PHOTO_PAGE_SIZE);
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedAlbum(null)}>← 戻る</Button>
          <h1 className="text-2xl font-bold">{selectedAlbum.label}</h1>
          <span className="text-sm text-muted-foreground">全 {selectedAlbum.photos.length}枚</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {visiblePhotos.map((p) => (
            <div key={p.id} className="relative aspect-square rounded-lg overflow-hidden bg-muted">
              <Image src={p.thumbnailUrl || p.imageUrl} alt={p.caption || ""} fill className="object-cover" unoptimized />
            </div>
          ))}
        </div>
        <Pagination
          currentPage={albumPage}
          totalItems={selectedAlbum.photos.length}
          pageSize={ALBUM_PHOTO_PAGE_SIZE}
          onNavigate={setAlbumPage}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">アルバム</h1>
        <div className="flex gap-2">
          <Button variant={groupBy === "month" ? "default" : "outline"} size="sm" onClick={() => setGroupBy("month")}>月別</Button>
          <Button variant={groupBy === "location" ? "default" : "outline"} size="sm" onClick={() => setGroupBy("location")}>場所別</Button>
        </div>
      </div>

      {albums.length === 0 ? (
        <Card><CardContent className="pt-6 text-center text-muted-foreground">写真がまだありません</CardContent></Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {albums.map((album) => (
            <button key={album.label} onClick={() => handleSelectAlbum(album)} className="text-left">
              <Card className="hover:bg-accent transition-colors cursor-pointer overflow-hidden">
                <div className="relative aspect-square bg-muted">
                  <Image src={album.coverUrl} alt="" fill className="object-cover" unoptimized />
                </div>
                <CardContent className="pt-3 pb-3">
                  <p className="font-semibold text-sm truncate">{album.label}</p>
                  <p className="text-xs text-muted-foreground">{album.photos.length}枚</p>
                </CardContent>
              </Card>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
