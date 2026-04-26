"use client";

import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "next-themes";
import { LocaleProvider } from "@/lib/i18n";
import { FontSizeProvider } from "@/lib/font-size";
import { ColorVisionProvider } from "@/lib/color-vision";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
        <LocaleProvider>
          <FontSizeProvider>
            <ColorVisionProvider>{children}</ColorVisionProvider>
          </FontSizeProvider>
        </LocaleProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
