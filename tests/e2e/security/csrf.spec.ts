import { test, expect } from '@playwright/test'

test.describe('CSRF（Cross-Site Request Forgery）対策テスト', () => {
  test('Origin ヘッダーなしのPOSTリクエストは拒否される', async ({ request }) => {
    const response = await request.post('/api/photos', {
      data: {
        imageUrl: 'https://example.com/image.jpg',
        caption: 'Test Photo',
      },
      headers: {
        // Origin ヘッダーを意図的に削除
      },
    })

    expect(response.status()).toBe(403)
    const body = await response.json()
    expect(body.error).toContain('Invalid origin')
  })

  test('異なるOriginからのPOSTリクエストは拒否される', async ({ request }) => {
    const response = await request.post('/api/photos', {
      data: {
        imageUrl: 'https://example.com/image.jpg',
        caption: 'Test Photo',
      },
      headers: {
        Origin: 'https://malicious-site.com',
      },
    })

    expect(response.status()).toBe(403)
  })

  test('正しいOriginからのPOSTリクエストは許可される', async ({ page }) => {
    // ログイン
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/dashboard')

    // 正規のフォームからの送信
    await page.goto('/upload')
    await page.setInputFiles('input[type="file"]', 'tests/fixtures/test-image.jpg')
    await page.fill('textarea[name="caption"]', 'Test Photo')
    await page.click('button[type="submit"]')

    // 成功することを確認
    await expect(page.locator('text=アップロードが完了しました')).toBeVisible()
  })

  test('異なるRefererからのPUTリクエストは拒否される', async ({ request, page }) => {
    // ログインしてセッションを取得
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/dashboard')

    // セッションCookieを取得
    const cookies = await page.context().cookies()

    // 異なるRefererでリクエスト
    const response = await request.put('/api/photos/photo-123', {
      data: {
        caption: 'Updated Caption',
      },
      headers: {
        Referer: 'https://malicious-site.com',
        Cookie: cookies.map((c) => `${c.name}=${c.value}`).join('; '),
      },
    })

    expect(response.status()).toBe(403)
  })

  test('DELETEリクエストもCSRF保護が適用される', async ({ request }) => {
    const response = await request.delete('/api/photos/photo-123', {
      headers: {
        Origin: 'https://malicious-site.com',
      },
    })

    expect(response.status()).toBe(403)
  })
})
