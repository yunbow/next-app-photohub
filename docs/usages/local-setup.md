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

---

## PostgreSQL 構築・運用手順

このプロジェクトは独立した PostgreSQL コンテナを `docker-compose.yml` で持つ設計です。本プロジェクトの DB は **ホスト側ポート `54333`** で公開されます (他の `next-app-*` プロジェクトとは衝突しないよう個別に割り当て済み)。

### 前提

- **Docker Desktop** が起動していること (`docker version` が通る)
- `.env` に `DATABASE_URL` が入っていること
- `npm install` 完了

### 1. PostgreSQL コンテナを起動

プロジェクトのルートで:

```powershell
docker compose up -d
```

- `-d` でバックグラウンド起動
- 初回はイメージ pull で 1〜2 分かかる
- 2 回目以降は数秒で立ち上がる

起動確認:

```powershell
docker compose ps
```

`STATUS` 列が `Up (healthy)` になっていれば OK (compose の healthcheck で `pg_isready` を見ている)。`(starting)` の間は接続失敗するので、healthy になるまで数秒待つ。

### 2. マイグレーション適用

スキーマを DB に反映 (初回 = テーブル作成、2 回目以降 = 差分適用):

```powershell
npm run db:migrate:dev
```

新しい migration を生成したいときは `--name` を渡す:

```powershell
npm run db:migrate:dev -- --name <name>
```

CI / 本番系では対話処理を伴わない deploy 系を使う:

```powershell
npm run db:migrate:deploy
```

### 3. SEED 投入 (任意)

開発用テストデータを投入:

```powershell
npm run db:seed
```

冪等なので何度実行しても重複しません。詳細は「[テストデータ・開発用ログイン情報](#テストデータ開発用ログイン情報)」を参照してください。

### 4. アプリ起動

```powershell
npm run dev
```

`http://localhost:3000` にアクセスして動作確認。

### 5. データ確認・操作

GUI で中身を見たい場合:

```powershell
npm run prisma:studio
```

`http://localhost:5555` で Prisma Studio が開きます。

CLI で直接 psql に入りたい場合:

```powershell
docker compose exec db psql -U app -d app
```

### ライフサイクル運用

| 操作 | コマンド | 備考 |
| --- | --- | --- |
| 停止 (データ保持) | `docker compose stop` | 次回 `start` で即復帰 |
| 再開 | `docker compose start` | |
| 完全停止＋コンテナ削除 | `docker compose down` | ボリュームは残る |
| **DB を完全リセット** | `docker compose down -v` | ⚠ 全データ消失 |
| ログ追跡 | `docker compose logs -f db` | エラー調査時 |

ハマったときの定番リセット手順:

```powershell
docker compose down -v
docker compose up -d
npm run db:migrate:dev
npm run db:seed:dev
```

### 複数プロジェクトを同時に起動する場合

`docker-compose.yml` の `name:` フィールドが各プロジェクトで異なるため、コンテナは独立して並走できます。ホスト側ポートも 54321〜54342 で固有割当なので衝突しません。

すべて起動するとメモリ消費が積み上がるので、使わないものは `docker compose stop` しておくのが無難です。

全プロジェクトの DB を一覧:

```powershell
docker ps --filter "name=next-app-" --format "table {{.Names}}\t{{.Ports}}\t{{.Status}}"
```

---

## テストデータ・開発用ログイン情報

### Seed スクリプト一覧

| コマンド | 説明 |
| --- | --- |
| `npm run db:seed` | 開発用データを投入（ローカル標準） |
| `npm run db:seed:dev` | 開発用データを明示的に投入 |
| `npm run db:seed:prod` | 本番用マスタデータのみ投入 |
| `prisma db seed` | `NODE_ENV` で自動判定（production → prod、それ以外 → dev） |

**安全装置:** `NODE_ENV=production` かつ `SEED_MODE=dev` の組み合わせは起動時エラーで拒否されます。全操作は upsert / 存在チェック済みなので冪等です。

### 開発用ログインアカウント

`npm run db:seed` を実行後、以下のアカウントでログインできます。

| ユーザー | メールアドレス | パスワード |
| --- | --- | --- |
| Alice | `alice@example.com` | `password123` |
| Bob | `bob@example.com` | `password123` |

### 投入されるデータ

| 種類 | 内容 |
| --- | --- |
| タグ | `nature` `city` `portrait` `travel` `food` `architecture` `sunset` `street` |
| ユーザー | Alice、Bob の 2 名 |
| 写真 | 各ユーザー 3 枚（計 6 枚）、タグ付き |
| コメント | 互いの写真に合計 4 件 |
| いいね | 互いの写真に合計 4 件 |
| フォロー | Alice ↔ Bob の相互フォロー |

### 初回起動の完全手順

```powershell
docker compose up -d
npm run db:migrate:dev
npm run db:seed
npm run dev
```

ブラウザで `http://localhost:3000` を開き、上記アカウントでログインして動作確認できます。

### DB をリセットしてやり直す場合

```powershell
docker compose down -v
docker compose up -d
npm run db:migrate:dev
npm run db:seed
```

---

### トラブルシューティング

| 症状 | 原因 | 対処 |
| --- | --- | --- |
| `port is already allocated` | 該当ポートが他のサービスで使用中 | `docker compose down`、または `netstat -ano \| Select-String "54333"` で犯人を特定 |
| `P1001: Can't reach database server` | コンテナがまだ healthy でない、もしくは `.env` の `DATABASE_URL` のポートと `docker-compose.yml` の publish ポートが不一致 | healthcheck 完了を待つ / `.env` を確認 |
| マイグレーションが破綻 | dev 環境で発生する典型 | `docker compose down -v` で DB をリセットしてから `npm run db:migrate:dev` |
