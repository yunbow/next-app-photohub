"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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

  const albums = groupBy === "month" ? groupByMonth(photos) : groupByLocation(photos);

  if (selectedAlbum) {
    return (
      <div className="space-y-6">
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="sm" onClick={() => setSelectedAlbum(null)}>← 戻る</Button>
          <h1 className="text-2xl font-bold">{selectedAlbum.label}</h1>
          <span className="text-sm text-muted-foreground">{selectedAlbum.photos.length}枚</span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {selectedAlbum.photos.map((p) => (
            <div key={p.id} className="aspect-square rounded-lg overflow-hidden bg-muted">
              <img src={p.thumbnailUrl || p.imageUrl} alt={p.caption || ""} className="w-full h-full object-cover" />
            </div>
          ))}
        </div>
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
            <button key={album.label} onClick={() => setSelectedAlbum(album)} className="text-left">
              <Card className="hover:bg-accent transition-colors cursor-pointer overflow-hidden">
                <div className="aspect-square bg-muted">
                  <img src={album.coverUrl} alt="" className="w-full h-full object-cover" />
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
