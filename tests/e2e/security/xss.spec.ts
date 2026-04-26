import { test, expect } from '@playwright/test'

test.describe('XSS（Cross-Site Scripting）対策テスト', () => {
  test.beforeEach(async ({ page }) => {
    // ログイン
    await page.goto('/login')
    await page.fill('input[name="email"]', 'test@example.com')
    await page.fill('input[name="password"]', 'password123')
    await page.click('button[type="submit"]')
    await page.waitForURL('/dashboard')
  })

  test('キャプションにスクリプトタグを含めても実行されない', async ({ page }) => {
    await page.goto('/upload')

    await page.setInputFiles('input[type="file"]', 'tests/fixtures/test-image.jpg')
    await page.fill('textarea[name="caption"]', '<script>alert("XSS")</script>')
    await page.click('button[type="submit"]')

    await page.waitForURL('/photos/*')

    // スクリプトが実行されないことを確認
    page.on('dialog', () => {
      throw new Error('Alert should not be triggered')
    })

    // テキストとしてエスケープされて表示されることを確認
    await expect(page.locator('text=<script>alert("XSS")</script>')).toBeVisible()
  })

  test('コメントにHTMLタグを含めてもエスケープされる', async ({ page }) => {
    await page.goto('/photos')
    await page.click('.photo-card:first-child')

    await page.fill('textarea[name="comment"]', '<img src=x onerror="alert(\'XSS\')">')
    await page.click('button[type="submit"]')

    // スクリプトが実行されないことを確認
    page.on('dialog', () => {
      throw new Error('Alert should not be triggered')
    })

    // テキストとしてエスケープされて表示されることを確認
    await expect(
      page.locator('text=<img src=x onerror="alert(\'XSS\')">')
    ).toBeVisible()
  })

  test('ユーザー名にスクリプトを含めても実行されない', async ({ page }) => {
    await page.goto('/settings')

    await page.fill('input[name="name"]', '<script>alert("XSS")</script>')
    await page.click('button[type="submit"]')

    // スクリプトが実行されないことを確認
    page.on('dialog', () => {
      throw new Error('Alert should not be triggered')
    })

    // エスケープされて表示されることを確認
    await expect(page.locator('text=<script>alert("XSS")</script>')).toBeVisible()
  })

  test('URLパラメータにスクリプトを含めても実行されない', async ({ page }) => {
    await page.goto('/search?q=<script>alert("XSS")</script>')

    // スクリプトが実行されないことを確認
    page.on('dialog', () => {
      throw new Error('Alert should not be triggered')
    })

    // 検索結果が安全に表示されることを確認
    await expect(page.locator('input[name="q"]')).toHaveValue(
      '<script>alert("XSS")</script>'
    )
  })

  test('Markdownキャプションでもスクリプトは実行されない', async ({ page }) => {
    await page.goto('/upload')

    await page.setInputFiles('input[type="file"]', 'tests/fixtures/test-image.jpg')
    await page.fill(
      'textarea[name="caption"]',
      '[Click me](javascript:alert("XSS"))'
    )
    await page.click('button[type="submit"]')

    await page.waitForURL('/photos/*')

    // リンクをクリックしてもスクリプトが実行されないことを確認
    const link = page.locator('a:has-text("Click me")')
    await expect(link).toHaveAttribute('href', '#')
    // または href が sanitize されていることを確認
  })

  test('画像URLにjavascriptプロトコルは使用できない', async ({ page }) => {
    await page.goto('/upload')

    // APIを直接叩いてjavascript: URLを送信
    const response = await page.request.post('/api/photos', {
      data: {
        imageUrl: 'javascript:alert("XSS")',
        caption: 'Test',
      },
    })

    // バリデーションエラーになることを確認
    expect(response.status()).toBe(400)
    const body = await response.json()
    expect(body.error).toContain('URL')
  })

  test('CSPヘッダーが設定されている', async ({ page }) => {
    const response = await page.goto('/')

    const cspHeader = response?.headers()['content-security-policy']
    expect(cspHeader).toBeDefined()
    expect(cspHeader).toContain("default-src 'self'")
    expect(cspHeader).toContain("script-src 'self'")
  })

  test('X-XSS-Protectionヘッダーが設定されている', async ({ page }) => {
    const response = await page.goto('/')

    const xssProtection = response?.headers()['x-xss-protection']
    expect(xssProtection).toBe('1; mode=block')
  })
})
