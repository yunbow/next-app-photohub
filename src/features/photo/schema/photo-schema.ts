import { z } from "zod";

export const CreatePhotoSchema = z.object({
  caption: z.string().max(2000, "キャプションは2000文字以内で入力してください").optional(),
  imageUrl: z.string().url("有効な画像URLを入力してください"),
  thumbnailUrl: z.string().url("有効なサムネイルURLを入力してください").optional(),
  width: z.number().int().positive().optional(),
  height: z.number().int().positive().optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
  location: z.string().max(200, "場所名は200文字以内で入力してください").optional(),
  visibility: z.enum(["public", "followers", "private"]).default("public"),
  tagIds: z.array(z.string()).optional(),
});

export const UpdatePhotoSchema = z.object({
  id: z.string().min(1, "IDは必須です"),
  caption: z.string().max(2000, "キャプションは2000文字以内で入力してください").optional(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  location: z.string().max(200, "場所名は200文字以内で入力してください").optional().nullable(),
  visibility: z.enum(["public", "followers", "private"]).optional(),
  tagIds: z.array(z.string()).optional(),
});

export const CreateLikeSchema = z.object({
  photoId: z.string().min(1, "写真IDは必須です"),
});

export const CreateCommentSchema = z.object({
  photoId: z.string().min(1, "写真IDは必須です"),
  content: z.string().min(1, "コメントは必須です").max(1000, "コメントは1000文字以内で入力してください"),
  parentId: z.string().optional(),
});

export const CreateReactionSchema = z.object({
  photoId: z.string().min(1, "写真IDは必須です"),
  type: z.enum(["heart", "clap", "wow", "fire", "love"]),
});

export const CreateReportSchema = z.object({
  photoId: z.string().min(1, "写真IDは必須です"),
  reason: z.string().min(1, "理由は必須です").max(500, "理由は500文字以内で入力してください"),
});

export type CreatePhotoInput = z.infer<typeof CreatePhotoSchema>;
export type UpdatePhotoInput = z.infer<typeof UpdatePhotoSchema>;
export type CreateLikeInput = z.infer<typeof CreateLikeSchema>;
export type CreateCommentInput = z.infer<typeof CreateCommentSchema>;
export type CreateReactionInput = z.infer<typeof CreateReactionSchema>;
export type CreateReportInput = z.infer<typeof CreateReportSchema>;
