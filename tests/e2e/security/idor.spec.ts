import { test, expect, type BrowserContext } from '@playwright/test'

test.describe('IDOR（Insecure Direct Object Reference）対策テスト', () => {
  let user1Context: BrowserContext
  let user2Context: BrowserContext
  let user1PhotoId: string

  test.beforeAll(async ({ browser }) => {
    // ユーザー1のコンテキスト作成
    user1Context = await browser.newContext()
    const user1Page = await user1Context.newPage()
    await user1Page.goto('/login')
    await user1Page.fill('input[name="email"]', 'user1@example.com')
    await user1Page.fill('input[name="password"]', 'password123')
    await user1Page.click('button[type="submit"]')
    await user1Page.waitForURL('/dashboard')

    // ユーザー1が写真をアップロード
    await user1Page.goto('/upload')
    await user1Page.setInputFiles('input[type="file"]', 'tests/fixtures/test-image.jpg')
    await user1Page.fill('textarea[name="caption"]', 'User1の写真')
    await user1Page.click('button[type="submit"]')
    await user1Page.waitForURL('/photos/*')
    user1PhotoId = user1Page.url().split('/').pop() || ''

    // ユーザー2のコンテキスト作成
    user2Context = await browser.newContext()
    const user2Page = await user2Context.newPage()
    await user2Page.goto('/login')
    await user2Page.fill('input[name="email"]', 'user2@example.com')
    await user2Page.fill('input[name="password"]', 'password123')
    await user2Page.click('button[type="submit"]')
    await user2Page.waitForURL('/dashboard')
  })

  test.afterAll(async () => {
    await user1Context.close()
    await user2Context.close()
  })

  test('他人の写真を削除できない', async () => {
    const user2Page = await user2Context.newPage()

    // ユーザー2がユーザー1の写真ページにアクセス
    await user2Page.goto(`/photos/${user1PhotoId}`)

    // 削除ボタンが表示されないことを確認
    const deleteButton = user2Page.locator('button:has-text("削除")')
    await expect(deleteButton).not.toBeVisible()

    // APIを直接叩いても削除できないことを確認
    const response = await user2Page.request.delete(`/api/photos/${user1PhotoId}`)
    expect(response.status()).toBe(403)
  })

  test('他人の写真を編集できない', async () => {
    const user2Page = await user2Context.newPage()

    await user2Page.goto(`/photos/${user1PhotoId}`)

    // 編集ボタンが表示されないことを確認
    const editButton = user2Page.locator('button:has-text("編集")')
    await expect(editButton).not.toBeVisible()

    // APIを直接叩いても編集できないことを確認
    const response = await user2Page.request.patch(`/api/photos/${user1PhotoId}`, {
      data: { caption: 'ハッキング試行' },
    })
    expect(response.status()).toBe(403)
  })

  test('他人のコメントを削除できない', async () => {
    const user1Page = await user1Context.newPage()
    const user2Page = await user2Context.newPage()

    // ユーザー1がコメント投稿
    await user1Page.goto(`/photos/${user1PhotoId}`)
    await user1Page.fill('textarea[name="comment"]', 'User1のコメント')
    await user1Page.click('button[type="submit"]')

    // コメントIDを取得（実装に応じて調整）
    const commentId = await user1Page
      .locator('.comment:has-text("User1のコメント")')
      .getAttribute('data-comment-id')

    // ユーザー2が同じページにアクセス
    await user2Page.goto(`/photos/${user1PhotoId}`)

    // ユーザー1のコメントに削除ボタンが表示されないことを確認
    const deleteButton = user2Page.locator(
      `.comment[data-comment-id="${commentId}"] button[aria-label="削除"]`
    )
    await expect(deleteButton).not.toBeVisible()

    // APIを直接叩いても削除できないことを確認
    const response = await user2Page.request.delete(`/api/comments/${commentId}`)
    expect(response.status()).toBe(403)
  })

  test('他人のいいねを削除できない', async () => {
    const user1Page = await user1Context.newPage()
    const user2Page = await user2Context.newPage()

    // ユーザー1がいいね
    await user1Page.goto(`/photos/${user1PhotoId}`)
    await user1Page.click('button[aria-label="いいね"]')

    // いいねIDを取得（実装に応じて調整）
    const likeId = await user1Page
      .locator('button[aria-label="いいね"]')
      .getAttribute('data-like-id')

    // ユーザー2がAPIを直接叩いても削除できないことを確認
    const response = await user2Page.request.delete(`/api/likes/${likeId}`)
    expect(response.status()).toBe(403)
  })

  test('プライベート写真は他人から見えない', async () => {
    const user1Page = await user1Context.newPage()
    const user2Page = await user2Context.newPage()

    // ユーザー1がプライベート写真をアップロード
    await user1Page.goto('/upload')
    await user1Page.setInputFiles('input[type="file"]', 'tests/fixtures/test-image.jpg')
    await user1Page.fill('textarea[name="caption"]', 'プライベート写真')
    await user1Page.selectOption('select[name="visibility"]', 'private')
    await user1Page.click('button[type="submit"]')
    await user1Page.waitForURL('/photos/*')
    const privatePhotoId = user1Page.url().split('/').pop()

    // ユーザー2がアクセスしても見えないことを確認
    await user2Page.goto(`/photos/${privatePhotoId}`)
    await expect(user2Page.locator('text=この写真は表示できません')).toBeVisible()

    // 写真一覧にも表示されないことを確認
    await user2Page.goto('/photos')
    await expect(user2Page.locator('text=プライベート写真')).not.toBeVisible()
  })

  test('フォロワー限定写真はフォロワーのみ閲覧可能', async () => {
    const user1Page = await user1Context.newPage()
    const user2Page = await user2Context.newPage()

    // ユーザー1がフォロワー限定写真をアップロード
    await user1Page.goto('/upload')
    await user1Page.setInputFiles('input[type="file"]', 'tests/fixtures/test-image.jpg')
    await user1Page.fill('textarea[name="caption"]', 'フォロワー限定写真')
    await user1Page.selectOption('select[name="visibility"]', 'followers')
    await user1Page.click('button[type="submit"]')
    await user1Page.waitForURL('/photos/*')
    const followersPhotoId = user1Page.url().split('/').pop()

    // フォローしていないユーザー2は見えない
    await user2Page.goto(`/photos/${followersPhotoId}`)
    await expect(user2Page.locator('text=この写真は表示できません')).toBeVisible()

    // ユーザー2がユーザー1をフォロー
    await user2Page.goto('/users/user1')
    await user2Page.click('button:has-text("フォロー")')

    // フォロー後は見えるようになる
    await user2Page.goto(`/photos/${followersPhotoId}`)
    await expect(user2Page.locator('text=フォロワー限定写真')).toBeVisible()
  })
})
