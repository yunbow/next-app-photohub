import { test, expect } from '@playwright/test'

test.describe('写真インタラクション機能', () => {
  test.beforeEach(async ({ page }) => {
    // ログイン
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/dashboard')
  })

  test('写真にいいねできる', async ({ page }) => {
    await page.goto('/photos')

    // 最初の写真を選択
    await page.click('.photo-card:first-child')

    // いいねボタンをクリック
    const likeButton = page.locator('button[aria-label="いいね"]')
    await likeButton.click()

    // いいね数が増加することを確認
    await expect(page.locator('text=1 いいね')).toBeVisible()

    // いいねボタンがアクティブ状態になることを確認
    await expect(likeButton).toHaveClass(/active/)
  })

  test('いいねを取り消せる', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    const likeButton = page.locator('button[aria-label="いいね"]')

    // いいね
    await likeButton.click()
    await expect(page.locator('text=1 いいね')).toBeVisible()

    // いいね取り消し
    await likeButton.click()
    await expect(page.locator('text=0 いいね')).toBeVisible()
  })

  test('コメントを投稿できる', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    // コメント入力
    await page.fill('textarea[name="comment"]', 'すばらしい写真ですね！')
    await page.click('button[type="submit"]')

    // コメントが表示されることを確認
    await expect(page.locator('text=すばらしい写真ですね！')).toBeVisible()
  })

  test('コメントに返信できる', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    // 既存のコメントに返信
    await page.click('.comment:first-child button[aria-label="返信"]')
    await page.fill('textarea[name="reply"]', 'ありがとうございます！')
    await page.click('button[type="submit"]')

    // 返信が表示されることを確認
    await expect(page.locator('text=ありがとうございます！')).toBeVisible()
  })

  test('リアクションスタンプを追加できる', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    // リアクションメニューを開く
    await page.click('button[aria-label="リアクション"]')

    // ハートリアクションを選択
    await page.click('button[data-reaction="heart"]')

    // リアクションが表示されることを確認
    await expect(page.locator('[data-reaction-count="heart"]')).toContainText('1')
  })

  test('自分のコメントを削除できる', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    // コメント投稿
    await page.fill('textarea[name="comment"]', '削除テストコメント')
    await page.click('button[type="submit"]')

    // コメントが表示されることを確認
    await expect(page.locator('text=削除テストコメント')).toBeVisible()

    // コメント削除
    await page.click('.comment:has-text("削除テストコメント") button[aria-label="削除"]')
    await page.click('button:has-text("削除する")')

    // コメントが削除されることを確認
    await expect(page.locator('text=削除テストコメント')).not.toBeVisible()
  })

  test('1000文字を超えるコメントは拒否される', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    const longComment = 'a'.repeat(1001)
    await page.fill('textarea[name="comment"]', longComment)
    await page.click('button[type="submit"]')

    await expect(
      page.locator('text=コメントは1000文字以内で入力してください')
    ).toBeVisible()
  })
})
