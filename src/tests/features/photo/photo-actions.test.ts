import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPhoto, updatePhoto, deletePhoto } from '@/features/photo/server/photo-actions'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

// Mock dependencies
vi.mock('@/lib/auth')
vi.mock('@/lib/prisma', () => ({
  prisma: {
    photo: {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findUnique: vi.fn(),
    },
  },
}))

describe('Photo Actions - Integration Tests', () => {
  const mockSession = {
    user: {
      id: 'user-123',
      email: 'test@example.com',
      name: 'Test User',
    },
  }

  beforeEach(() => {
    vi.clearAllMocks()
  })

  describe('createPhoto', () => {
    it('認証済みユーザーが写真を作成できる', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)
      vi.mocked(prisma.photo.create).mockResolvedValue({
        id: 'photo-123',
        userId: 'user-123',
        imageUrl: 'https://example.com/image.jpg',
        caption: 'Test Photo',
        visibility: 'public',
        createdAt: new Date(),
        updatedAt: new Date(),
      } as any)

      const result = await createPhoto({
        imageUrl: 'https://example.com/image.jpg',
        caption: 'Test Photo',
        visibility: 'public',
      })

      expect(result.success).toBe(true)
      if (result.success) {
        expect(result.data.id).toBe('photo-123')
      }
      expect(prisma.photo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: 'user-123',
            imageUrl: 'https://example.com/image.jpg',
          }),
        })
      )
    })

    it('未認証ユーザーは写真を作成できない', async () => {
      vi.mocked(auth).mockResolvedValue(null as any)

      const result = await createPhoto({
        imageUrl: 'https://example.com/image.jpg',
        caption: 'Test Photo',
        visibility: 'public',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error).toBe('認証が必要です')
      }
      expect(prisma.photo.create).not.toHaveBeenCalled()
    })

    it('無効なURLは拒否される', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)

      const result = await createPhoto({
        imageUrl: 'invalid-url',
        caption: 'Test Photo',
        visibility: 'public',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error).toContain('失敗')
      }
    })

    it('キャプションが2000文字を超える場合は拒否される', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)

      const longCaption = 'a'.repeat(2001)
      const result = await createPhoto({
        imageUrl: 'https://example.com/image.jpg',
        caption: longCaption,
        visibility: 'public',
      })

      expect(result.success).toBe(false)
    })
  })

  describe('updatePhoto', () => {
    it('所有者は写真を更新できる', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue({
        id: 'photo-123',
        userId: 'user-123',
        imageUrl: 'https://example.com/image.jpg',
      } as any)
      vi.mocked(prisma.photo.update).mockResolvedValue({
        id: 'photo-123',
        caption: 'Updated Caption',
      } as any)

      const result = await updatePhoto({
        id: 'photo-123',
        caption: 'Updated Caption',
      })

      expect(result.success).toBe(true)
      expect(prisma.photo.update).toHaveBeenCalled()
    })

    it('他人の写真は更新できない（IDOR対策）', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue({
        id: 'photo-123',
        userId: 'other-user-456',
        imageUrl: 'https://example.com/image.jpg',
      } as any)

      const result = await updatePhoto({
        id: 'photo-123',
        caption: 'Updated Caption',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error).toContain('権限')
      }
      expect(prisma.photo.update).not.toHaveBeenCalled()
    })

    it('存在しない写真は更新できない', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue(null)

      const result = await updatePhoto({
        id: 'non-existent',
        caption: 'Updated Caption',
      })

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error).toContain('見つかりません')
      }
    })
  })

  describe('deletePhoto', () => {
    it('所有者は写真を削除できる', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue({
        id: 'photo-123',
        userId: 'user-123',
      } as any)
      vi.mocked(prisma.photo.delete).mockResolvedValue({} as any)

      const result = await deletePhoto('photo-123')

      expect(result.success).toBe(true)
      expect(prisma.photo.delete).toHaveBeenCalledWith({
        where: { id: 'photo-123' },
      })
    })

    it('他人の写真は削除できない（IDOR対策）', async () => {
      vi.mocked(auth).mockResolvedValue(mockSession as any)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue({
        id: 'photo-123',
        userId: 'other-user-456',
      } as any)

      const result = await deletePhoto('photo-123')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error).toContain('権限')
      }
      expect(prisma.photo.delete).not.toHaveBeenCalled()
    })

    it('未認証ユーザーは写真を削除できない', async () => {
      vi.mocked(auth).mockResolvedValue(null as any)

      const result = await deletePhoto('photo-123')

      expect(result.success).toBe(false)
      if (!result.success) {
        expect(result.error).toBe('認証が必要です')
      }
    })
  })
})
