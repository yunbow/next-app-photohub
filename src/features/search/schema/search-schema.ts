import { z } from "zod";

export const SearchPhotosSchema = z.object({
  query: z.string().optional(),
  userId: z.string().optional(),
  tagId: z.string().optional(),
  visibility: z.enum(["public", "followers", "private"]).optional(),
  sortBy: z.enum(["recent", "popular", "oldest"]).default("recent"),
  limit: z.number().int().positive().max(100).default(20),
  offset: z.number().int().min(0).default(0),
});

export const SearchUsersSchema = z.object({
  query: z.string().min(1, "検索キーワードは必須です"),
  limit: z.number().int().positive().max(50).default(20),
  offset: z.number().int().min(0).default(0),
});

export type SearchPhotosInput = z.infer<typeof SearchPhotosSchema>;
export type SearchUsersInput = z.infer<typeof SearchUsersSchema>;
