import { z } from "zod";

export const CreateFollowSchema = z.object({
  followingId: z.string().min(1, "フォロー対象のユーザーIDは必須です"),
});

export type CreateFollowInput = z.infer<typeof CreateFollowSchema>;
