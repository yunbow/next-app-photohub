import { NextRequest, NextResponse } from "next/server";
import { generateRSSFeed } from "@/features/rss/server/rss-actions";

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const userId = searchParams.get("userId") || undefined;

  const rss = await generateRSSFeed(userId);

  if (!rss) {
    return NextResponse.json({ error: "Failed to generate RSS feed" }, { status: 500 });
  }

  return new NextResponse(rss, {
    headers: {
      "Content-Type": "application/xml",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
