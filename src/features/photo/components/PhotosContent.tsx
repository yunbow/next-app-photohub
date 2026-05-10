"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Pagination } from "@/components/ui/pagination";
import { deletePhoto } from "@/features/photo/server/photo-actions";
import { PhotoDetailModal } from "@/features/photo/components/PhotoDetailModal";
import { PhotoEditor } from "@/features/photo/components/PhotoEditor";
import { toast } from "sonner";
import { Pencil } from "lucide-react";

type Photo = {
  id: string; caption: string | null; imageUrl: string; thumbnailUrl: string | null; visibility: string; location: string | null; createdAt: Date;
  _count: { likes: number; comments: number };
};

const visibilityLabels: Record<string, string> = { public: "公開", followers: "フォロワー", private: "非公開" };

interface PhotosContentProps {
  photos: Photo[];
  total: number;
  currentPage: number;
  pageSize: number;
  baseHref: string;
  isPremium?: boolean;
}

export function PhotosContent({
  photos,
  total,
  currentPage,
  pageSize,
  baseHref,
  isPremium = false,
}: PhotosContentProps) {
  const router = useRouter();
  const [filter, setFilter] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [selectedPhotoId, setSelectedPhotoId] = useState<string | null>(null);
  const [editTarget, setEditTarget] = useState<Photo | null>(null);

  const filtered = photos.filter((p) => {
    if (!filter) return true;
    const q = filter.toLowerCase();
    return p.caption?.toLowerCase().includes(q) || p.location?.toLowerCase().includes(q);
  });

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    const result = await deletePhoto(deleteTarget);
    setIsDeleting(false);
    setDeleteTarget(null);
    if (result.success) { toast.success("写真を削除しました"); router.refresh(); }
    else { toast.error(result.error.message); }
  };

  const handleEditSave = (_newUrl: string) => {
    toast.success("編集を保存しました");
    setEditTarget(null);
    router.refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">マイ写真</h1>
        <p className="text-sm text-muted-foreground">全 {total}枚</p>
      </div>

      <Input
        placeholder="このページ内をキャプション、場所で検索..."
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />

      {filtered.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center text-muted-foreground">
            {filter ? "このページ内に検索結果がありません" : "写真がまだありません"}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {filtered.map((p) => (
            <div key={p.id} className="relative group">
              <div
                className="relative aspect-square rounded-lg overflow-hidden bg-muted cursor-pointer"
                onClick={() => setSelectedPhotoId(p.id)}
              >
                <Image
                  src={p.thumbnailUrl || p.imageUrl}
                  alt={p.caption || ""}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition-colors rounded-lg flex flex-col justify-between p-2 opacity-0 group-hover:opacity-100 pointer-events-none">
                <div className="flex justify-end gap-1 pointer-events-auto">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="h-6 px-2 text-xs"
                    onClick={(e) => { e.stopPropagation(); setEditTarget(p); }}
                    title="編集"
                  >
                    <Pencil className="h-3 w-3" />
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    className="h-6 px-2 text-xs"
                    onClick={(e) => { e.stopPropagation(); setDeleteTarget(p.id); }}
                  >
                    削除
                  </Button>
                </div>
                <div className="text-white text-xs">
                  {p.caption && <p className="truncate">{p.caption}</p>}
                  <div className="flex items-center gap-2 mt-0.5">
                    <span>♥ {p._count.likes}</span>
                    <span>💬 {p._count.comments}</span>
                    <span>{visibilityLabels[p.visibility]}</span>
                  </div>
                  {p.location && <p className="truncate mt-0.5">📍 {p.location}</p>}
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

      {/* Delete confirmation */}
      <Dialog open={!!deleteTarget} onOpenChange={() => setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>写真を削除</DialogTitle>
            <DialogDescription>この写真を削除しますか？この操作は取り消せません。</DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>キャンセル</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? "削除中..." : "削除"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Photo editor dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => { if (!open) setEditTarget(null); }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              写真を編集
              {!isPremium && (
                <Badge variant="secondary" className="text-xs">Premium限定</Badge>
              )}
            </DialogTitle>
            <DialogDescription>
              フィルターや回転を適用して写真を編集します。
            </DialogDescription>
          </DialogHeader>
          {editTarget && (
            <PhotoEditor
              imageUrl={editTarget.imageUrl}
              onSave={handleEditSave}
              isPremium={isPremium}
            />
          )}
        </DialogContent>
      </Dialog>

      <PhotoDetailModal
        photoId={selectedPhotoId}
        onClose={() => setSelectedPhotoId(null)}
      />
    </div>
  );
}
