// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPhoto, updatePhoto, deletePhoto } from '@/features/photo/server/photo-actions'
import { auth } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { getUserPlan } from '@/lib/get-user-plan'
import {
  expectSuccess,
  expectFailure,
  mockSession,
  mockAuth,
} from '@/tests/helpers/action-helpers'
import { describeStandardActionCases } from '@/tests/helpers/action-cases'

// Mock dependencies
vi.mock('@/lib/auth')
vi.mock('@/lib/get-user-plan')
vi.mock('@/lib/prisma', () => ({
  prisma: {
    photo: {
      create: vi.fn(),
      update: vi.fn(),
      delete: vi.fn(),
      findUnique: vi.fn(),
      count: vi.fn(),
    },
  },
}))

describe('Photo Actions - Integration Tests', () => {
  const session = mockSession()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(getUserPlan).mockResolvedValue('free' as any)
    vi.mocked(prisma.photo.count).mockResolvedValue(0)
  })

  describe('createPhoto', () => {
    it('認証済みユーザーが写真を作成できる', async () => {
      mockAuth(vi.mocked(auth), session)
      vi.mocked(prisma.photo.create).mockResolvedValue({
        id: 'photo-123',
        userId: session.user.id,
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

      expectSuccess(result)
      expect(result.data.id).toBe('photo-123')
      expect(prisma.photo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            userId: session.user.id,
            imageUrl: 'https://example.com/image.jpg',
          }),
        })
      )
    })

    it('無効なURLは拒否される', async () => {
      mockAuth(vi.mocked(auth), session)

      const result = await createPhoto({
        imageUrl: 'invalid-url',
        caption: 'Test Photo',
        visibility: 'public',
      })

      expectFailure(result, 'INTERNAL_ERROR')
    })

    it('キャプションが2000文字を超える場合は拒否される', async () => {
      mockAuth(vi.mocked(auth), session)

      const result = await createPhoto({
        imageUrl: 'https://example.com/image.jpg',
        caption: 'a'.repeat(2001),
        visibility: 'public',
      })

      expectFailure(result, 'INTERNAL_ERROR')
    })

    describeStandardActionCases('createPhoto', {
      unauth: async () => {
        mockAuth(vi.mocked(auth), null)
        return createPhoto({
          imageUrl: 'https://example.com/image.jpg',
          caption: 'Test Photo',
          visibility: 'public',
        })
      },
    })
  })

  describe('updatePhoto', () => {
    it('所有者は写真を更新できる', async () => {
      mockAuth(vi.mocked(auth), session)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue({
        id: 'photo-123',
        userId: session.user.id,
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

      expectSuccess(result)
      expect(prisma.photo.update).toHaveBeenCalled()
    })

    it('存在しない写真は更新できない', async () => {
      mockAuth(vi.mocked(auth), session)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue(null)

      const result = await updatePhoto({
        id: 'non-existent',
        caption: 'Updated Caption',
      })

      expectFailure(result, 'NOT_FOUND')
    })

    describeStandardActionCases('updatePhoto', {
      unauth: async () => {
        mockAuth(vi.mocked(auth), null)
        return updatePhoto({ id: 'photo-123', caption: 'Updated Caption' })
      },
      overreach: async () => {
        mockAuth(vi.mocked(auth), session)
        vi.mocked(prisma.photo.findUnique).mockResolvedValue({
          id: 'photo-123',
          userId: 'other-user-456',
          imageUrl: 'https://example.com/image.jpg',
        } as any)
        return updatePhoto({ id: 'photo-123', caption: 'Updated Caption' })
      },
    })
  })

  describe('deletePhoto', () => {
    it('所有者は写真を削除できる', async () => {
      mockAuth(vi.mocked(auth), session)
      vi.mocked(prisma.photo.findUnique).mockResolvedValue({
        id: 'photo-123',
        userId: session.user.id,
      } as any)
      vi.mocked(prisma.photo.delete).mockResolvedValue({} as any)

      const result = await deletePhoto('photo-123')

      expectSuccess(result)
      expect(prisma.photo.delete).toHaveBeenCalledWith({
        where: { id: 'photo-123' },
      })
    })

    describeStandardActionCases('deletePhoto', {
      unauth: async () => {
        mockAuth(vi.mocked(auth), null)
        return deletePhoto('photo-123')
      },
      overreach: async () => {
        mockAuth(vi.mocked(auth), session)
        vi.mocked(prisma.photo.findUnique).mockResolvedValue({
          id: 'photo-123',
          userId: 'other-user-456',
        } as any)
        return deletePhoto('photo-123')
      },
    })
  })
})
