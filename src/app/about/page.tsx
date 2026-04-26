"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-2xl p-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">このサービスについて</CardTitle>
        </CardHeader>
        <CardContent className="prose dark:prose-invert max-w-none">
          <section>
            <h2 className="text-xl font-semibold mb-3">サービス概要</h2>
            <p>PhotoHubは、写真の投稿・共有・管理ができるフォトプラットフォームです。お気に入りの写真をアップロードし、アルバムで整理・共有することができます。</p>
          </section>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">主な機能</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>写真のアップロードと管理</li>
              <li>アルバム・タグによる整理</li>
              <li>写真の公開・共有機能</li>
              <li>いいね・コメント機能</li>
              <li>ダークモード・多言語対応</li>
            </ul>
          </section>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">技術スタック</h2>
            <p>Next.js / TypeScript / Prisma / Tailwind CSS</p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
