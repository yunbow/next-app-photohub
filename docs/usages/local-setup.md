# ローカル環境構築手順

PhotoHub のローカル開発環境を立ち上げる手順をまとめます。

---

## 前提条件

| ツール | 推奨バージョン | 備考 |
| --- | --- | --- |
| Node.js | 22.x（22.14 で動作確認） | `node -v` で確認 |
| npm | 10.x 以上 | Node.js に同梱 |
| Docker Desktop | 最新版 | PostgreSQL・MinIO の起動に使用 |
| Git | 任意 | リポジトリのクローンに使用 |
| OpenSSL | 任意 | `NEXTAUTH_SECRET` 生成用 |

---

## クイックスタート

```bash
git clone <repository-url> next-app-photohub
cd next-app-photohub
npm install
cp .env.example .env        # 環境変数を設定（後述）
docker compose up -d        # PostgreSQL + MinIO + stripe-mock を起動
npm run db:migrate:dev      # マイグレーション適用
npm run db:seed             # テストデータ投入（picsum.photos→R2 に画像をアップロード）
npm run dev                 # 開発サーバ起動
```

ブラウザで <http://localhost:3000> を開いて動作確認します。

> **注意**: `npm run db:seed` は picsum.photos から画像を取得し R2/MinIO にアップロードするため、事前に R2 環境変数 4 つ以上をセットしておく必要があります（後述の「オブジェクトストレージ」セクション）。

---

## 環境変数の設定

`.env.example` を `.env` にコピーして必須項目を埋めます。

```bash
cp .env.example .env
```

### 必須項目

| 変数 | 用途 | 値 |
| --- | --- | --- |
| `DATABASE_URL` | PostgreSQL 接続先 | `postgresql://app:app@localhost:54333/app?schema=public` |
| `NEXTAUTH_SECRET` | セッション暗号化キー（32 文字以上） | `openssl rand -base64 48` の出力 |
| `NEXTAUTH_URL` | アプリのベース URL | `http://localhost:3000` |

`NEXTAUTH_SECRET` の生成:

```bash
openssl rand -base64 48
```

### オブジェクトストレージ（R2 / MinIO）

`docker compose up -d` で起動した MinIO を使う場合は、以下の値をそのまま使えます（`.env.example` にデフォルト値として記載済み）。

| 変数 | ローカル（MinIO）の値 |
| --- | --- |
| `R2_ACCESS_KEY_ID` | `minioadmin` |
| `R2_SECRET_ACCESS_KEY` | `minioadmin` |
| `R2_BUCKET_NAME` | `photohub` |
| `R2_ENDPOINT` | `http://localhost:9000` |
| `R2_PUBLIC_URL` | `http://localhost:9000/photohub` |

4 変数 (`R2_ACCESS_KEY_ID` / `R2_SECRET_ACCESS_KEY` / `R2_BUCKET_NAME` / `R2_ENDPOINT`) がすべてセットされると `R2_ENABLED=true` になり、画像は MinIO（本番では Cloudflare R2）に保存されます。未設定の場合は `public/uploads/` ローカルにフォールバックしますが、**`npm run db:seed`（dev seed）は R2 必須** で、未設定だと起動時にエラーで停止します。

また CSP (`src/middleware.ts`) は `R2_PUBLIC_URL` のオリジンを自動で `img-src` に追加します。R2 設定変更後はブラウザをリロードしてください。

### その他のオプション項目

OAuth・SMTP は使用しない場合、空欄のままで構いません。片方だけ設定すると起動時エラーになるため、使う場合は必ずペアでセットしてください。詳細は `.env.example` のコメントを参照してください。

---

## Docker サービス

本プロジェクトは `docker-compose.yml` で **PostgreSQL**・**MinIO**・**stripe-mock** を管理します。

| サービス | 用途 | ホスト側アクセス先 |
| --- | --- | --- |
| `db` | PostgreSQL | `localhost:54333` |
| `minio` | オブジェクトストレージ（S3 互換） | S3 API: `localhost:9000` |
| `minio-init` | バケット初期化（1 回のみ実行） | — |
| `stripe-mock` | Stripe API モック（決済なし） | `http://localhost:12111` |

### 起動・停止

```bash
docker compose up -d      # バックグラウンド起動
docker compose ps         # 状態確認（healthy になるまで待つ）
docker compose stop       # 停止（データ保持）
docker compose start      # 再開
docker compose down       # コンテナ削除（ボリュームは残る）
docker compose down -v    # 完全リセット ⚠ 全データ消失
```

### MinIO コンソール

ブラウザで <http://localhost:9001> を開き、`minioadmin` / `minioadmin` でログインするとバケット内のファイルを GUI で確認できます。

---

## Stripe（サブスクリプション決済）

### ローカル開発: stripe-mock を使う

`docker compose up -d` を実行すると `stripe-mock` が `http://localhost:12111` で起動します。`.env.example` のデフォルト値をそのまま `.env` にコピーすれば追加設定なしで Stripe API 呼び出しが動作します。

```bash
docker compose up -d        # stripe-mock も一緒に起動
docker compose ps           # stripe-mock が healthy になるまで確認
```

**stripe-mock の制約:**

| 動作すること | 動作しないこと |
| --- | --- |
| Checkout セッション生成 API | Stripe Checkout 画面へのリダイレクト |
| Customer Portal セッション生成 API | Stripe Portal 画面へのリダイレクト |
| Subscription 取得・一覧 API | Webhook 受信（stripe-mock は送信しない） |

> 実際の決済 UI を確認したい場合は、後述する Stripe CLI + テストモードキーを使用してください。

### 本番・統合テスト: Stripe CLI + テストモードキー

実際の Stripe Checkout 画面や Webhook を確認する場合は、Stripe ダッシュボードで取得したテストモードキーを使います。

```bash
# .env の STRIPE_API_BASE をコメントアウトまたは削除
# STRIPE_API_BASE=  ← 削除か空にする

# テストモードキーを設定
STRIPE_SECRET_KEY="sk_test_..." 
STRIPE_WEBHOOK_SECRET="whsec_..."
STRIPE_BASIC_PRICE_ID="price_..."
STRIPE_PREMIUM_PRICE_ID="price_..."
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
```

Webhook をローカルに転送するには Stripe CLI を使います。

```bash
# Stripe CLI インストール (macOS)
brew install stripe/stripe-cli/stripe

# Webhook をローカル dev サーバに転送
stripe listen --forward-to http://localhost:3111/api/stripe/webhook
```

表示される `whsec_...` を `.env` の `STRIPE_WEBHOOK_SECRET` に設定します。

### 環境変数まとめ

| 変数 | ローカル（stripe-mock）| 本番 / テスト（Stripe CLI）|
| --- | --- | --- |
| `STRIPE_SECRET_KEY` | `sk_test_123` | Stripe ダッシュボードの値 |
| `STRIPE_WEBHOOK_SECRET` | `whsec_test_placeholder` | `stripe listen` が出力する値 |
| `STRIPE_BASIC_PRICE_ID` | `price_basic_local` | Stripe で作成した Price の ID |
| `STRIPE_PREMIUM_PRICE_ID` | `price_premium_local` | Stripe で作成した Price の ID |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | `pk_test_123` | Stripe ダッシュボードの値 |
| `STRIPE_API_BASE` | `http://localhost:12111` | **設定しない**（削除） |

---

## データベース操作

### マイグレーション

```bash
npm run db:migrate:dev                          # スキーマ変更を適用（対話あり）
npm run db:migrate:dev -- --name <名前>         # 新規マイグレーションを生成
npm run db:migrate:deploy                       # CI / 本番用（対話なし）
npm run db:migrate:status                       # 適用状況の確認
```

### GUI・CLI

```bash
npm run prisma:studio                           # Prisma Studio（http://localhost:5555）
docker compose exec db psql -U app -d app       # psql で直接操作
```

### DB のリセット手順

Prisma の標準コマンドでテーブル drop → 全マイグレーション再適用 → seed 実行までを一発で行います。

```bash
npx prisma migrate reset --force
```

> **AI エージェントから実行する場合**: Prisma 6 以降、AI 経由の `migrate reset` は安全のため明示同意が要求されます。`PRISMA_USER_CONSENT_FOR_DANGEROUS_AI_ACTION` 環境変数にユーザの承諾文言を渡して再実行してください。

ボリュームから完全に作り直したい場合（PostgreSQL 自体をリセット）:

```bash
docker compose down -v
docker compose up -d
npm run db:migrate:dev
npm run db:seed
```

---

## テストデータ・開発用ログイン情報

### Seed コマンド

| コマンド | 説明 |
| --- | --- |
| `npm run db:seed` | 開発用データを投入（ローカル標準） |
| `npm run db:seed:dev` | 開発用データを明示的に投入 |
| `npm run db:seed:prod` | 本番用マスタデータのみ投入 |

全操作は冪等です。`NODE_ENV=production` かつ `SEED_MODE=dev` の組み合わせは起動時エラーで拒否されます。

### 開発用ログインアカウント

`npm run db:seed` を実行後に使えます。プランは Subscription にひもづきます（決済機能の確認用）。

| ユーザー | メールアドレス | パスワード | プラン |
| --- | --- | --- | --- |
| Alice | `alice@example.com` | `password123` | premium |
| Bob | `bob@example.com` | `password123` | free |
| Charlie | `charlie@example.com` | `password123` | basic |

### 投入されるデータ

| 種類 | 内容 |
| --- | --- |
| タグ | `nature` `city` `portrait` `travel` `food` `architecture` `sunset` `street` |
| ユーザー | Alice (premium) / Bob (free) / Charlie (basic) の 3 名 |
| 写真 | 各ユーザー 3 枚（計 9 枚）、タグ付き |
| コメント | 合計 8 件 |
| いいね | 合計 8 件 |
| フォロー | 3 名すべての相互フォロー（合計 6 件） |
| 画像本体 | picsum.photos から取得し R2/MinIO の `photos/{userId}/seed-{key}.jpg` にアップロード |

> 写真 URL は DB 上では `R2_PUBLIC_URL` 配下の R2/MinIO URL になります。再 seed しても既存レコードは検出して再アップロードを skip するため冪等です。

---

## テスト・リント

### テスト

| 用途 | コマンド |
| --- | --- |
| ユニットテスト（watch） | `npm run test` |
| ユニットテスト（1 回実行） | `npm run test:run` |
| カバレッジ付き | `npm run test:coverage` |
| E2E テスト | `npm run test:e2e` |
| E2E テスト（UI モード） | `npm run test:e2e:ui` |

E2E を初回実行する前に Playwright のブラウザを取得します。

```bash
npx playwright install
```

### リント・フォーマット

```bash
npm run lint           # ESLint
npm run format         # Prettier で書き換え
npm run format:check   # Prettier チェックのみ
```

---

## トラブルシューティング

### `prisma generate` が失敗する

`node_modules` を削除してから再インストールしてください。

```bash
rm -rf node_modules
npm install
```

### `P1001: Can't reach database server`

`docker compose ps` で `db` が `healthy` になっているか確認してください。起動直後は `(starting)` のため数秒待つ必要があります。また `.env` の `DATABASE_URL` のポートが `54333` になっているか確認してください。

### `NEXTAUTH_SECRET must be at least 32 chars`

`openssl rand -base64 48` の出力を `.env` の `NEXTAUTH_SECRET` にそのまま貼り付けてください。

### `port is already allocated`

他のプロセスがポートを使用しています。`docker compose down` した上で、以下で使用プロセスを特定してください。

```bash
lsof -i :54333    # macOS / Linux
netstat -ano | grep 54333   # Windows
```

### マイグレーションが破綻した

`docker compose down -v` で DB をリセットしてから `npm run db:migrate:dev` を再実行してください。

### ポート 3000 が使用中

別ポートで起動する場合は、`.env` の `NEXTAUTH_URL` も合わせて変更してください。

```bash
npm run dev -- -p 3001
```

---

## 参考

- `.env.example` — 設定可能な環境変数の一覧
- `prisma/schema.prisma` — データベーススキーマ
- `package.json` の `scripts` — 利用可能な npm スクリプト一覧
