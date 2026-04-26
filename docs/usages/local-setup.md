# ローカル環境構築手順

PhotoHub のローカル開発環境を立ち上げる手順をまとめます。

## 前提条件

| ツール | 推奨バージョン | 備考 |
| --- | --- | --- |
| Node.js | 22.x（22.14 で動作確認） | `node -v` で確認 |
| npm | 10.x 以上 | Node.js に同梱 |
| Git | 任意 | リポジトリのクローンに使用 |
| OpenSSL | 任意 | `NEXTAUTH_SECRET` 生成用（`openssl rand -base64 32`） |

> Windows の場合は PowerShell または Git Bash の利用を想定しています。本書では Unix 系のコマンドで記載していますが、`npm` 系コマンドは PowerShell でもそのまま動作します。

## 1. リポジトリの取得

```bash
git clone <repository-url> next-app-photohub
cd next-app-photohub
```

## 2. 依存関係のインストール

```bash
npm install
```

`postinstall` で `prisma generate` が走り、Prisma Client が生成されます。

## 3. 環境変数の設定

`.env.example` を `.env` にコピーして編集します。

```bash
cp .env.example .env
```

ローカル開発で必須の値は次の 3 つです。

| 変数 | 用途 | サンプル値 |
| --- | --- | --- |
| `DATABASE_URL` | Prisma の接続先 | `file:./dev.db`（SQLite） |
| `NEXTAUTH_SECRET` | セッション暗号化キー（32 文字以上） | `openssl rand -base64 32` の出力 |
| `NEXTAUTH_URL` | アプリのベース URL | `http://localhost:3000` |

OAuth・SMTP は未使用なら空欄のままで構いません（`.env.example` のコメントを参照）。

`NEXTAUTH_SECRET` の生成例:

```bash
openssl rand -base64 32
```

## 4. データベースの初期化

SQLite ファイルとマイグレーションを適用します。

```bash
npm run db:migrate:dev
```

- `prisma/dev.db` が作成され、初期マイグレーション（`20260423000000_init`）が適用されます。
- スキーマを変更したときも同じコマンドでマイグレーションを生成・適用できます。

マイグレーション状態の確認:

```bash
npm run db:migrate:status
```

## 5. 開発サーバの起動

```bash
npm run dev
```

ブラウザで <http://localhost:3000> を開いて動作確認します。

## 6. テストの実行

| 用途 | コマンド |
| --- | --- |
| ユニットテスト（watch） | `npm run test` |
| ユニットテスト（1 回実行） | `npm run test:run` |
| カバレッジ付き | `npm run test:coverage` |
| E2E テスト | `npm run test:e2e` |
| E2E テスト（UI モード） | `npm run test:e2e:ui` |

E2E テストは `tests/e2e/` 配下、ユニットテストは `src/tests/` 配下にあります。Vitest 側の設定で `tests/e2e/**` は自動的に除外されています。

E2E を初回実行する際は Playwright のブラウザを取得しておきます。

```bash
npx playwright install
```

## 7. リント・フォーマット

```bash
npm run lint           # ESLint
npm run format         # Prettier で書き換え
npm run format:check   # Prettier チェックのみ
```

## トラブルシューティング

### `prisma generate` が失敗する

`node_modules` を削除してから `npm install` をやり直してください。

```bash
rm -rf node_modules
npm install
```

### `DATABASE_URL` 関連のエラーで起動できない

`.env` に `DATABASE_URL` が設定されているか確認します。SQLite を使う場合は `file:./dev.db` のような相対パス指定が必要です。

### `NEXTAUTH_SECRET must be at least 32 chars`

`.env` の `NEXTAUTH_SECRET` を 32 文字以上に設定してください。`openssl rand -base64 32` の出力をそのまま貼り付ければ要件を満たします。

### ポート 3000 が使用中

別ポートで起動する場合:

```bash
npm run dev -- -p 3001
```

このとき `.env` の `NEXTAUTH_URL` も合わせて変更してください。

## 参考

- `.env.example` — 設定可能な環境変数の一覧
- `prisma/schema.prisma` — データベーススキーマ
- `package.json` の `scripts` — 利用可能な npm スクリプト
