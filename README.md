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
| ORM / DB | Prisma 6 / PostgreSQL（Docker） |
| オブジェクトストレージ | Cloudflare R2（本番） / MinIO（開発・S3 互換） |
| UI | Tailwind CSS 4 / Radix UI / shadcn/ui |
| バリデーション | Zod 4 |
| フォーム | React Hook Form |
| データ取得 | TanStack Query |
| ロギング | pino |
| テスト | Vitest（ユニット） / Playwright（E2E） |
| 画像処理 | sharp |
| 決済 | Stripe（本番） / stripe-mock（開発） |

## ディレクトリ構成

```
.
├── prisma/                    # Prisma スキーマ・マイグレーション
├── public/                    # 静的アセット
├── src/
│   ├── app/                   # App Router（ルーティング・ページ）
│   ├── components/            # 共通コンポーネント
│   ├── features/              # 機能単位のモジュール
│   │   ├── photo/             #   写真投稿・編集・コメント・いいね
│   │   ├── album/             #   アルバム（月別・場所別グループ）
│   │   ├── social/            #   フォロー
│   │   ├── favorites/         #   お気に入り
│   │   ├── home/              #   ダッシュボード（新着・人気）
│   │   ├── upload/            #   画像アップロード（R2/MinIO）
│   │   ├── user/              #   プロフィール・フォロワー / フォロー一覧
│   │   ├── billing/           #   Stripe サブスクリプション
│   │   ├── map/               #   位置情報マップ
│   │   ├── rss/               #   RSS フィード
│   │   ├── search/ / tag/ / auth/ / settings/
│   │   └── ...
│   ├── lib/                   # 共通ユーティリティ・設定
│   │   ├── auth/              #   NextAuth 設定
│   │   ├── prisma/            #   Prisma クライアント
│   │   ├── storage/           #   R2/MinIO クライアント
│   │   ├── config/env.ts      #   環境変数バリデーション (Zod)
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
# DATABASE_URL / NEXTAUTH_SECRET / NEXTAUTH_URL ほか必須項目を設定

# 3. ローカル基盤（PostgreSQL + MinIO + stripe-mock）を起動
docker compose up -d

# 4. データベースの初期化
npm run db:migrate:dev

# 5. テストデータ投入（seed は picsum.photos から画像を取得し R2/MinIO にアップロードします）
npm run db:seed

# 6. 開発サーバの起動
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
| `npm run type-check` | TypeScript 型チェック（`tsc --noEmit`） |
| `npm run format` | Prettier でフォーマット |
| `npm run format:check` | Prettier チェック |
| `npm run test` | Vitest（watch モード） |
| `npm run test:unit` / `test:run` | Vitest を 1 回実行 |
| `npm run test:coverage` | カバレッジ付きで実行 |
| `npm run test:e2e` | Playwright E2E テスト |
| `npm run test:e2e:ui` | Playwright を UI モードで起動 |
| `npm run db:migrate:dev` | 開発用マイグレーション適用 |
| `npm run db:migrate:deploy` | 本番用マイグレーション適用 |
| `npm run db:migrate:status` | マイグレーション状態の確認 |
| `npm run db:seed` / `db:seed:dev` | 開発用データ投入（picsum.photos→R2 アップロードを含む） |
| `npm run db:seed:prod` | 本番用マスタデータのみ投入 |
| `npm run prisma:studio` | Prisma Studio（<http://localhost:5555>） |
| `npm run upload:static` | `public/brand/` 配下の画像を R2/MinIO にアップロード |
| `npm run analyze` | バンドルサイズ解析 |

## 環境変数

| 変数 | 必須 | 説明 |
| --- | --- | --- |
| `DATABASE_URL` | ✓ | PostgreSQL 接続文字列（例: `postgresql://app:app@localhost:54333/app?schema=public`） |
| `NEXTAUTH_SECRET` | ✓ | セッション暗号化キー（32 文字以上） |
| `NEXTAUTH_URL` | ✓ | アプリのベース URL |
| `R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_ENDPOINT` | △ | オブジェクトストレージ設定。4 つすべて揃うと R2/MinIO が有効になる。`npm run db:seed` および本番のアップロード機能で必須 |
| `R2_PUBLIC_URL` | – | 画像配信用の公開 URL（未設定時は `R2_ENDPOINT/<bucket>` にフォールバック） |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | – | Google OAuth（両方セットするか両方未設定） |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | – | GitHub OAuth（両方セットするか両方未設定） |
| `SMTP_HOST` / `SMTP_USER` / `SMTP_PASSWORD` ほか | – | メール送信設定（3 つセットで有効化） |
| `STRIPE_*` | △ | 決済設定。ローカルは stripe-mock デフォルト値を `.env.example` から流用 |
| `MAX_FILE_SIZE` | – | アップロード上限（MB、既定 10） |
| `UPLOAD_DIR` | – | R2 未設定時のフォールバック保存先 |

詳細は `.env.example` および [docs/usages/local-setup.md](./docs/usages/local-setup.md) を参照してください。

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
