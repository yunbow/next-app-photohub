import { z } from "zod";

export const CreateTagSchema = z.object({
  name: z.string().min(1, "タグ名は必須です").max(50, "タグ名は50文字以内で入力してください"),
});

export const SearchTagSchema = z.object({
  query: z.string().min(1, "検索キーワードは必須です"),
});

export type CreateTagInput = z.infer<typeof CreateTagSchema>;
export type SearchTagInput = z.infer<typeof SearchTagSchema>;
