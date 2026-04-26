import { test, expect } from '@playwright/test'

test.describe('写真アップロード機能', () => {
  test.beforeEach(async ({ page }) => {
    // ログイン処理（実際の認証フローに合わせて調整）
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/dashboard')
  })

  test('単一の写真をアップロードできる', async ({ page }) => {
    await page.goto('/upload')

    // ファイル選択
    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles('tests/fixtures/test-image.jpg')

    // キャプション入力
    await page.fill('textarea[name="caption"]', 'テスト写真のキャプション')

    // 可視性設定
    await page.selectOption('select[name="visibility"]', 'public')

    // アップロード実行
    await page.click('button[type="submit"]')

    // 成功メッセージ確認
    await expect(page.locator('text=アップロードが完了しました')).toBeVisible()

    // 写真一覧に表示されることを確認
    await page.goto('/photos')
    await expect(page.locator('text=テスト写真のキャプション')).toBeVisible()
  })

  test('複数の写真を同時にアップロードできる', async ({ page }) => {
    await page.goto('/upload')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles([
      'tests/fixtures/test-image-1.jpg',
      'tests/fixtures/test-image-2.jpg',
    ])

    await page.click('button[type="submit"]')

    await expect(page.locator('text=2枚の写真をアップロードしました')).toBeVisible()
  })

  test('10MBを超えるファイルは拒否される', async ({ page }) => {
    await page.goto('/upload')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles('tests/fixtures/large-image.jpg')

    await page.click('button[type="submit"]')

    await expect(
      page.locator('text=ファイルサイズは10MB以下にしてください')
    ).toBeVisible()
  })

  test('サポートされていないファイル形式は拒否される', async ({ page }) => {
    await page.goto('/upload')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles('tests/fixtures/test-document.pdf')

    await expect(
      page.locator('text=JPEG、PNG、WebP、GIFのみアップロード可能です')
    ).toBeVisible()
  })

  test('キャプションが2000文字を超える場合はエラーが表示される', async ({ page }) => {
    await page.goto('/upload')

    const fileInput = page.locator('input[type="file"]')
    await fileInput.setInputFiles('tests/fixtures/test-image.jpg')

    const longCaption = 'a'.repeat(2001)
    await page.fill('textarea[name="caption"]', longCaption)

    await page.click('button[type="submit"]')

    await expect(
      page.locator('text=キャプションは2000文字以内で入力してください')
    ).toBeVisible()
  })
})
