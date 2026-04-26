"use client";

import { useState, useEffect, useTransition, useRef } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import Image from "next/image";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Heart, MapPin } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { getPhotoDetail } from "@/features/photo/server/photo-actions";
import { createLike, deleteLike } from "@/features/photo/server/like-actions";
import { createComment } from "@/features/photo/server/comment-actions";

type PhotoDetail = NonNullable<Awaited<ReturnType<typeof getPhotoDetail>>>;
type Comment = PhotoDetail["comments"][number];

type Props = {
  photoId: string | null;
  onClose: () => void;
};

function getImageUrl(src: string | null | undefined): string | undefined {
  if (!src) return undefined;
  if (src.startsWith("data:") || src.startsWith("http")) return src;
  if (src.startsWith("/uploads/")) return `/api/images${src.replace("/uploads/", "/")}`;
  return src;
}

function formatDate(date: Date): string {
  return new Date(date).toLocaleDateString("ja-JP", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function PhotoDetailModal({ photoId, onClose }: Props) {
  const { data: session } = useSession();
  const [photo, setPhoto] = useState<PhotoDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [liked, setLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(0);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [isPending, startTransition] = useTransition();
  const commentsEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!photoId) return;
    const controller = new AbortController();
    startTransition(() => {
      setLoading(true);
      setCommentText("");
    });
    getPhotoDetail(photoId).then((data) => {
      if (controller.signal.aborted) return;
      if (data) {
        setPhoto(data);
        setLiked(data.isLiked);
        setLikeCount(data._count.likes);
        setComments(data.comments);
      }
      setLoading(false);
    });
    return () => controller.abort();
  }, [photoId, startTransition]);

  const handleLike = () => {
    if (!photo) return;
    startTransition(async () => {
      if (liked) {
        const result = await deleteLike(photo.id);
        if (result.success) {
          setLiked(false);
          setLikeCount((n) => n - 1);
        } else {
          toast.error(result.error.message);
        }
      } else {
        const result = await createLike({ photoId: photo.id });
        if (result.success) {
          setLiked(true);
          setLikeCount((n) => n + 1);
        } else {
          toast.error(result.error.message);
        }
      }
    });
  };

  const handleComment = () => {
    if (!photo || !commentText.trim() || !session?.user) return;
    const content = commentText.trim();
    startTransition(async () => {
      const result = await createComment({ photoId: photo.id, content });
      if (result.success) {
        setComments((prev) => [
          ...prev,
          {
            id: result.data.id,
            content,
            createdAt: new Date(),
            user: {
              id: session.user.id ?? "",
              name: session.user.name ?? null,
              image: session.user.image ?? null,
            },
          },
        ]);
        setCommentText("");
        setTimeout(() => {
          commentsEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 50);
      } else {
        toast.error(result.error.message);
      }
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleComment();
    }
  };

  return (
    <Dialog open={!!photoId} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-5xl w-[95vw] p-0 gap-0 overflow-hidden h-[92vh] md:h-[88vh]">
        <DialogTitle className="sr-only">写真の詳細</DialogTitle>

        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-2 border-primary border-t-transparent" />
          </div>
        ) : photo ? (
          <div className="flex flex-col md:flex-row h-full overflow-hidden">

            {/* Photo */}
            <div className="relative bg-black flex items-center justify-center shrink-0 h-[40%] md:h-auto md:flex-1">
              <Image
                src={photo.imageUrl}
                alt={photo.caption || ""}
                fill
                className="object-contain"
                unoptimized
              />
            </div>

            {/* Info + Comments */}
            <div className="flex flex-col md:w-[340px] min-h-0 border-l bg-background">

              {/* User */}
              <div className="px-4 py-3 border-b flex items-center gap-3 shrink-0">
                <Link href={`/users/${photo.user.id}`} onClick={onClose}>
                  <Avatar className="h-9 w-9">
                    <AvatarImage src={getImageUrl(photo.user.image)} />
                    <AvatarFallback className="text-sm">
                      {photo.user.name?.[0]?.toUpperCase() ?? "U"}
                    </AvatarFallback>
                  </Avatar>
                </Link>
                <div className="flex-1 min-w-0">
                  <Link
                    href={`/users/${photo.user.id}`}
                    onClick={onClose}
                    className="text-sm font-semibold hover:underline truncate block"
                  >
                    {photo.user.name ?? "Unknown"}
                  </Link>
                  <p className="text-xs text-muted-foreground">{formatDate(photo.createdAt)}</p>
                </div>
              </div>

              {/* Caption / Location / Tags */}
              {(photo.caption || photo.location || photo.tags.length > 0) && (
                <div className="px-4 py-3 border-b space-y-2 shrink-0">
                  {photo.caption && (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{photo.caption}</p>
                  )}
                  {photo.location && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {photo.location}
                    </p>
                  )}
                  {photo.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1">
                      {photo.tags.map(({ tag }) => (
                        <span
                          key={tag.id}
                          className="text-xs bg-accent text-accent-foreground px-2 py-0.5 rounded-full"
                        >
                          #{tag.name}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Comments */}
              <ScrollArea className="flex-1 min-h-0">
                <div className="px-4 py-3 space-y-4">
                  {comments.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-6">
                      コメントはまだありません
                    </p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="flex gap-2.5">
                        <Link href={`/users/${c.user.id}`} onClick={onClose} className="shrink-0">
                          <Avatar className="h-7 w-7">
                            <AvatarImage src={getImageUrl(c.user.image)} />
                            <AvatarFallback className="text-xs">
                              {c.user.name?.[0]?.toUpperCase() ?? "U"}
                            </AvatarFallback>
                          </Avatar>
                        </Link>
                        <div className="flex-1 min-w-0">
                          <Link
                            href={`/users/${c.user.id}`}
                            onClick={onClose}
                            className="text-xs font-semibold truncate block hover:underline"
                          >
                            {c.user.name ?? "Unknown"}
                          </Link>
                          <p className="text-sm break-words leading-relaxed">{c.content}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{formatDate(c.createdAt)}</p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={commentsEndRef} />
                </div>
              </ScrollArea>

              {/* Like + Comment input */}
              <div className="px-4 py-3 border-t space-y-3 shrink-0">
                <button
                  onClick={handleLike}
                  disabled={isPending || !session}
                  className={cn(
                    "flex items-center gap-1.5 text-sm font-medium transition-colors disabled:opacity-50",
                    liked
                      ? "text-red-500 hover:text-red-400"
                      : "text-muted-foreground hover:text-red-500"
                  )}
                  aria-label={liked ? "いいねを取り消す" : "いいねする"}
                >
                  <Heart className={cn("h-5 w-5 transition-all", liked && "fill-current")} />
                  <span>{likeCount}</span>
                </button>

                {session && (
                  <div className="flex gap-2 items-end">
                    <Textarea
                      placeholder="コメントを追加... (Enterで送信)"
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      onKeyDown={handleKeyDown}
                      rows={2}
                      className="resize-none text-sm flex-1"
                      disabled={isPending}
                    />
                    <Button
                      size="sm"
                      onClick={handleComment}
                      disabled={!commentText.trim() || isPending}
                      className="shrink-0"
                    >
                      送信
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
