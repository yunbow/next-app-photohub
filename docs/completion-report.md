# テストカバレッジ計測レポート

- 実行日時: 2026-05-10 11:46 (JST)
- コマンド: `npm run test:coverage` (`vitest run --coverage`)
- ランナー: Vitest v4.1.5 / Coverage provider: `@vitest/coverage-v8`

## 結果サマリ

| 指標 | カバレッジ | 計測値 |
| --- | --- | --- |
| Statements | **54.18%** | 123 / 227 |
| Branches | **45.65%** | 84 / 184 |
| Functions | **66.66%** | 28 / 42 |
| Lines | **55.65%** | 123 / 221 |

| 項目 | 件数 |
| --- | --- |
| Test Files | 2 passed |
| Tests | 32 passed |
| Duration | 5.56s |

## ファイル別カバレッジ

| ファイル | Stmts | Branch | Funcs | Lines | Uncovered |
| --- | ---: | ---: | ---: | ---: | --- |
| All files | 54.18% | 45.65% | 66.66% | 55.65% | — |
| `src/features/photo/server/photo-actions.ts` | 51.72% | 44.82% | 41.66% | 52.17% | …64, 182, 204-400 |
| `src/lib/get-user-plan.ts` | 0% | 0% | 0% | 0% | 6-11 |
| `src/lib/logger.ts` | 100% | 66.66% | 100% | 100% | 5-7 |
| `src/lib/plan-features.ts` | 75% | 100% | 66.66% | 75% | 14 |
| `src/lib/auth/config.ts` | 6.06% | 23.52% | 0% | 6.25% | 32-110 |
| `src/lib/config/env.ts` | 84.61% | 53.84% | 100% | 84.61% | 75, 86, 97-102 |
| `src/tests/helpers/action-cases.ts` | 76.92% | 70% | 87.5% | 83.33% | 76, 124-126 |
| `src/tests/helpers/action-helpers.ts` | 77.77% | 60% | 100% | 87.5% | 10 |

## 注記

- カバレッジ対象は **テストから import されたファイルに限定** されています。`vitest.config.ts` に `coverage.include` / `coverage.all: true` 等が指定されていないため、コードベース全体の網羅率ではありません。
- 主な未計測領域:
  - `src/features/photo/server/photo-actions.ts` の中盤以降(204-400 行)
  - `src/lib/get-user-plan.ts` 全体
  - `src/lib/auth/config.ts` の認証プロバイダ設定部分(32-110 行)
- 既存テストファイル: `src/tests/features/photo/photo-actions.test.ts` ほか 1 件、合計 32 ケース。
- `@vitest/coverage-v8@^4.0.18` を本計測のために devDependency に追加しました。

## 次に検討すべきこと(参考)

- `vitest.config.ts` に `coverage: { all: true, include: ['src/**/*.{ts,tsx}'], exclude: [...] }` を追加して、コードベース全体に対する網羅率を測れるようにする。
- 未テスト領域への対応:
  - `getPhotos` / `countPhotos` / `getPhotoDetail` のクエリ系
  - `like-actions.ts` / `comment-actions.ts` / `follow-actions.ts` (フォロー周りはユーザの最近の機能追加箇所)
  - 新規追加した `src/components/ui/pagination.tsx` の単体テスト
- カバレッジ閾値 (`coverage.thresholds`) を設定して CI で回帰防止する。
