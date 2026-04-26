"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl p-4 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl">利用規約</CardTitle>
        </CardHeader>
        <CardContent className="prose dark:prose-invert max-w-none">
          <p className="text-sm text-muted-foreground">最終更新日: 2026年4月13日</p>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">第1条（適用）</h2>
            <p>本利用規約（以下「本規約」といいます）は、PhotoHub（以下「本サービス」といいます）の利用条件を定めるものです。ユーザーは、本規約に同意した上で、本サービスを利用するものとします。</p>
          </section>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">第2条（定義）</h2>
            <p className="mb-2">本規約において使用する用語の定義は、次のとおりとします。</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>「本サービス」とは、写真の投稿・共有・管理を行うプラットフォームをいいます。</li>
              <li>「ユーザー」とは、本サービスを利用する全ての方をいいます。</li>
              <li>「投稿データ」とは、ユーザーが本サービスにアップロードした写真、コメント等のデータをいいます。</li>
            </ul>
          </section>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">第3条（コンテンツ）</h2>
            <p>ユーザーが投稿した写真の著作権はユーザーに帰属します。他者の著作権を侵害する写真の投稿は禁止します。</p>
          </section>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">第4条（禁止事項）</h2>
            <p className="mb-2">ユーザーは、以下の行為をしてはなりません。</p>
            <ul className="list-disc pl-6 space-y-2">
              <li>法令または公序良俗に違反するコンテンツの投稿</li>
              <li>他者のプライバシーを侵害する写真の投稿</li>
              <li>不適切・違法なコンテンツのアップロード</li>
              <li>サービスの運営を妨害する行為</li>
              <li>不正アクセスやスパム行為</li>
            </ul>
          </section>

          <section className="mt-6">
            <h2 className="text-xl font-semibold mb-3">第5条（免責事項）</h2>
            <p>本サービスは個人の学習目的で提供されており、商用サービスではありません。本サービスの利用により生じた損害について、運営者は一切の責任を負いません。</p>
          </section>
        </CardContent>
      </Card>
    </div>
  );
}
