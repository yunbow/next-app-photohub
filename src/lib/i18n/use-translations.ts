"use client";

import { useLocaleContext } from "./context";

type NestedKeyOf<T> = T extends object
  ? {
      [K in keyof T]: K extends string
        ? T[K] extends object
          ? `${K}.${NestedKeyOf<T[K]>}` | K
          : K
        : never;
    }[keyof T]
  : never;

export function useTranslations() {
  const { t: translations } = useLocaleContext();

  const t = (key: NestedKeyOf<typeof translations>): string => {
    const keys = key.split(".");
    let value: any = translations;

    for (const k of keys) {
      if (value && typeof value === "object" && k in value) {
        value = value[k];
      } else {
        return key; // Return key if path not found
      }
    }

    return typeof value === "string" ? value : key;
  };

  return { t };
}
