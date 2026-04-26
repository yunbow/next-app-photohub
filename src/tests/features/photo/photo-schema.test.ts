import { describe, it, expect } from "vitest";
import {
  CreatePhotoSchema,
  UpdatePhotoSchema,
  CreateLikeSchema,
  CreateCommentSchema,
  CreateReactionSchema,
  CreateReportSchema,
} from "@/features/photo/schema/photo-schema";

describe("CreatePhotoSchema", () => {
  it("should validate valid photo data", () => {
    const validData = {
      imageUrl: "https://example.com/photo.jpg",
      caption: "テスト写真",
      visibility: "public" as const,
    };

    const result = CreatePhotoSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should validate photo with location data", () => {
    const validData = {
      imageUrl: "https://example.com/photo.jpg",
      latitude: 35.6762,
      longitude: 139.6503,
      location: "東京",
      visibility: "public" as const,
    };

    const result = CreatePhotoSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should validate all visibility options", () => {
    const visibilities = ["public", "followers", "private"] as const;

    visibilities.forEach((visibility) => {
      const validData = {
        imageUrl: "https://example.com/photo.jpg",
        visibility,
      };

      const result = CreatePhotoSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  it("should reject invalid imageUrl", () => {
    const invalidData = {
      imageUrl: "invalid-url",
    };

    const result = CreatePhotoSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("should reject invalid latitude", () => {
    const invalidData = {
      imageUrl: "https://example.com/photo.jpg",
      latitude: 100,
    };

    const result = CreatePhotoSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("should reject invalid longitude", () => {
    const invalidData = {
      imageUrl: "https://example.com/photo.jpg",
      longitude: 200,
    };

    const result = CreatePhotoSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe("UpdatePhotoSchema", () => {
  it("should validate valid update data", () => {
    const validData = {
      id: "photo-123",
      caption: "更新されたキャプション",
    };

    const result = UpdatePhotoSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should validate partial update", () => {
    const validData = {
      id: "photo-123",
      visibility: "private" as const,
    };

    const result = UpdatePhotoSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should reject missing id", () => {
    const invalidData = {
      caption: "更新されたキャプション",
    };

    const result = UpdatePhotoSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe("CreateLikeSchema", () => {
  it("should validate valid like data", () => {
    const validData = {
      photoId: "photo-123",
    };

    const result = CreateLikeSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should reject empty photoId", () => {
    const invalidData = {
      photoId: "",
    };

    const result = CreateLikeSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe("CreateCommentSchema", () => {
  it("should validate valid comment data", () => {
    const validData = {
      photoId: "photo-123",
      content: "素晴らしい写真ですね！",
    };

    const result = CreateCommentSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should validate comment with parentId", () => {
    const validData = {
      photoId: "photo-123",
      content: "返信コメント",
      parentId: "comment-456",
    };

    const result = CreateCommentSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should reject empty content", () => {
    const invalidData = {
      photoId: "photo-123",
      content: "",
    };

    const result = CreateCommentSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("should reject content exceeding 1000 characters", () => {
    const invalidData = {
      photoId: "photo-123",
      content: "a".repeat(1001),
    };

    const result = CreateCommentSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe("CreateReactionSchema", () => {
  it("should validate valid reaction data", () => {
    const validData = {
      photoId: "photo-123",
      type: "heart" as const,
    };

    const result = CreateReactionSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should validate all reaction types", () => {
    const types = ["heart", "clap", "wow", "fire", "love"] as const;

    types.forEach((type) => {
      const validData = {
        photoId: "photo-123",
        type,
      };

      const result = CreateReactionSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });
  });

  it("should reject invalid reaction type", () => {
    const invalidData = {
      photoId: "photo-123",
      type: "invalid",
    };

    const result = CreateReactionSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});

describe("CreateReportSchema", () => {
  it("should validate valid report data", () => {
    const validData = {
      photoId: "photo-123",
      reason: "不適切なコンテンツ",
    };

    const result = CreateReportSchema.safeParse(validData);
    expect(result.success).toBe(true);
  });

  it("should reject empty reason", () => {
    const invalidData = {
      photoId: "photo-123",
      reason: "",
    };

    const result = CreateReportSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });

  it("should reject reason exceeding 500 characters", () => {
    const invalidData = {
      photoId: "photo-123",
      reason: "a".repeat(501),
    };

    const result = CreateReportSchema.safeParse(invalidData);
    expect(result.success).toBe(false);
  });
});
