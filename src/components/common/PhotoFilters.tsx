"use client";

import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search } from "lucide-react";
import { useTranslations } from "@/lib/i18n/use-translations";

interface PhotoFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  tag?: string;
  onTagChange: (value: string) => void;
  sortBy: string;
  onSortChange: (value: string) => void;
  tags?: Array<{ id: string; name: string }>;
}

export function PhotoFilters({
  search,
  onSearchChange,
  tag,
  onTagChange,
  sortBy,
  onSortChange,
  tags = [],
}: PhotoFiltersProps) {
  const { t } = useTranslations();

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder={t("common.search")}
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>

      {tags.length > 0 && (
        <Select value={tag || "all"} onValueChange={onTagChange}>
          <SelectTrigger className="w-full sm:w-[180px]">
            <SelectValue placeholder={t("common.allTags")} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{t("common.allTags")}</SelectItem>
            {tags.map((tagItem) => (
              <SelectItem key={tagItem.id} value={tagItem.id}>
                {tagItem.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}

      <Select value={sortBy} onValueChange={onSortChange}>
        <SelectTrigger className="w-full sm:w-[180px]">
          <SelectValue placeholder={t("common.sortBy")} />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="latest">{t("common.latest")}</SelectItem>
          <SelectItem value="oldest">{t("common.oldest")}</SelectItem>
          <SelectItem value="popular">{t("common.popular")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
