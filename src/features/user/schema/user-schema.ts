import { z } from "zod";

export const UpdateProfileSchema = z.object({
  name: z.string().min(1, "名前は必須です").max(100, "名前は100文字以内で入力してください").optional(),
  bio: z.string().max(500, "自己紹介は500文字以内で入力してください").optional().nullable(),
  website: z.string().url("有効なURLを入力してください").optional().nullable(),
  image: z.string().url("有効な画像URLを入力してください").optional().nullable(),
});

export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
