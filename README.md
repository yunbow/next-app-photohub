# PhotoHub

写真の投稿・共有・コミュニケーションを行う Web アプリケーションです。Next.js（App Router）と Prisma を中心に構築しています。

## 主な機能

- 写真の投稿・編集・削除（公開範囲設定: public / followers / private）
- いいね・リアクション・コメントによるインタラクション
- タグ・アルバム・お気に入りでの整理
- ユーザー検索・フォロー機能
- 位置情報付き写真のマップ表示
- RSS フィード配信
- ダークモード・カラービジョン補助・フォントサイズ調整・多言語（日本語 / 英語）対応

## 技術スタック

| カテゴリ | 採用技術 |
| --- | --- |
| Framework | Next.js 16（App Router） / React 19 |
| 言語 | TypeScript |
| 認証 | NextAuth.js v5（Auth.js） |
| ORM / DB | Prisma 6 / SQLite（開発）・PostgreSQL（本番想定） |
| UI | Tailwind CSS 4 / Radix UI / shadcn/ui |
| バリデーション | Zod 4 |
| フォーム | React Hook Form |
| データ取得 | TanStack Query |
| ロギング | pino |
| テスト | Vitest（ユニット） / Playwright（E2E） |
| 画像処理 | sharp |

## ディレクトリ構成

```
.
├── prisma/                    # Prisma スキーマ・マイグレーション
├── public/                    # 静的アセット
├── src/
│   ├── app/                   # App Router（ルーティング・ページ）
│   ├── components/            # 共通コンポーネント
│   ├── features/              # 機能単位のモジュール
│   │   ├── photo/             #   写真投稿・編集
│   │   ├── album/             #   アルバム
│   │   ├── social/            #   フォロー / いいね / コメント
│   │   ├── search/            #   検索
│   │   ├── tag/               #   タグ
│   │   ├── auth/              #   認証
│   │   └── ...
│   ├── hooks/                 # カスタムフック
│   ├── lib/                   # 共通ユーティリティ・設定
│   │   ├── auth/              #   NextAuth 設定
│   │   ├── prisma/            #   Prisma クライアント
│   │   ├── config/env.ts      #   環境変数バリデーション
│   │   └── ...
│   ├── tests/                 # ユニットテスト
│   ├── types/                 # 型定義
│   └── middleware.ts          # 認証ミドルウェア
├── tests/e2e/                 # Playwright E2E テスト
└── docs/                      # ドキュメント
```

## クイックスタート

```bash
# 1. 依存関係のインストール
npm install

# 2. 環境変数の設定
cp .env.example .env
# DATABASE_URL / NEXTAUTH_SECRET / NEXTAUTH_URL を設定

# 3. データベースの初期化
npm run db:migrate:dev

# 4. 開発サーバの起動
npm run dev
```

ブラウザで <http://localhost:3000> を開きます。

詳細は [docs/usages/local-setup.md](./docs/usages/local-setup.md) を参照してください。

## npm スクリプト

| コマンド | 説明 |
| --- | --- |
| `npm run dev` | 開発サーバを起動 |
| `npm run build` | プロダクションビルド |
| `npm run start` | プロダクションサーバ起動 |
| `npm run lint` | ESLint を実行 |
| `npm run format` | Prettier でフォーマット |
| `npm run format:check` | Prettier チェック |
| `npm run test` | Vitest（watch モード） |
| `npm run test:run` | Vitest を 1 回実行 |
| `npm run test:coverage` | カバレッジ付きで実行 |
| `npm run test:e2e` | Playwright E2E テスト |
| `npm run test:e2e:ui` | Playwright を UI モードで起動 |
| `npm run db:migrate:dev` | 開発用マイグレーション適用 |
| `npm run db:migrate:deploy` | 本番用マイグレーション適用 |
| `npm run db:migrate:status` | マイグレーション状態の確認 |
| `npm run analyze` | バンドルサイズ解析 |

## 環境変数

| 変数 | 必須 | 説明 |
| --- | --- | --- |
| `DATABASE_URL` | ✓ | Prisma の接続先（例: `file:./dev.db`） |
| `NEXTAUTH_SECRET` | ✓ | セッション暗号化キー（32 文字以上） |
| `NEXTAUTH_URL` | ✓ | アプリのベース URL |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | – | Google OAuth（オプション） |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | – | GitHub OAuth（オプション） |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` ほか | – | メール送信設定（オプション） |
| `MAX_FILE_SIZE` | – | アップロード上限（MB、既定 10） |
| `UPLOAD_DIR` | – | アップロード先ディレクトリ |

詳細は `.env.example` を参照してください。

## テスト

```bash
# ユニットテスト
npm run test:run

# E2E テスト（初回のみ Playwright のブラウザを取得）
npx playwright install
npm run test:e2e
```

Vitest 設定で `tests/e2e/**` は除外しているため、ユニットテストと E2E は独立して実行できます。

## ライセンス

[MIT](./LICENSE)
