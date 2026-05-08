"use server";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import sharp from "sharp";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { existsSync } from "fs";
import { sanitize } from "@/lib/image/sanitize";
import { R2_ENABLED, uploadPhotoToR2 } from "@/lib/storage/r2";

function logSecurityEvent(event: string, details: Record<string, unknown>) {
  logger.warn({ event, ...details }, "Security event");
}

async function getSession() {
  try {
    return await auth();
  } catch (error) {
    logger.error({ err: error }, "Error getting session");
    return null;
  }
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"];

export async function uploadPhoto(
  formData: FormData
): Promise<ActionResult<{ url: string; thumbnailUrl: string; width: number; height: number }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_upload", {});
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const file = formData.get("file") as File;
    if (!file) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "ファイルが選択されていません" } };
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "サポートされていないファイル形式です" } };
    }

    if (file.size > MAX_FILE_SIZE) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "ファイルサイズが大きすぎます（最大10MB）" } };
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const metadata = await sharp(buffer).metadata();

    if (R2_ENABLED) {
      const processedBuffer = await sanitize(buffer)
        .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
        .jpeg({ quality: 90 })
        .toBuffer();

      const thumbBuffer = await sanitize(buffer)
        .resize(400, 400, { fit: "cover" })
        .jpeg({ quality: 80 })
        .toBuffer();

      const url = await uploadPhotoToR2({
        userId: session.user.id,
        buffer: processedBuffer,
        contentType: "image/jpeg",
      });
      const thumbnailUrl = await uploadPhotoToR2({
        userId: session.user.id,
        buffer: thumbBuffer,
        contentType: "image/jpeg",
        suffix: "thumb",
      });

      logger.info({ userId: session.user.id, size: file.size }, "Photo uploaded to R2");
      return { success: true, data: { url, thumbnailUrl, width: metadata.width || 0, height: metadata.height || 0 } };
    }

    // R2 未設定時: ローカルファイルシステムにフォールバック
    const uploadDir = join(process.cwd(), "public", "uploads", session.user.id);
    if (!existsSync(uploadDir)) {
      await mkdir(uploadDir, { recursive: true });
    }

    const filename = `${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, "_")}`;
    const filepath = join(uploadDir, filename);

    await sanitize(buffer)
      .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
      .jpeg({ quality: 90 })
      .toFile(filepath);

    const thumbnailFilename = `thumb-${filename}`;
    const thumbnailPath = join(uploadDir, thumbnailFilename);

    await sanitize(buffer)
      .resize(400, 400, { fit: "cover" })
      .jpeg({ quality: 80 })
      .toFile(thumbnailPath);

    const url = `/uploads/${session.user.id}/${filename}`;
    const thumbnailUrl = `/uploads/${session.user.id}/${thumbnailFilename}`;

    logger.info({ userId: session.user.id, filename, size: file.size }, "Photo uploaded");
    return { success: true, data: { url, thumbnailUrl, width: metadata.width || 0, height: metadata.height || 0 } };
  } catch (error) {
    logger.error({ error }, "Failed to upload photo");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "写真のアップロードに失敗しました" } };
  }
}

export async function uploadMultiplePhotos(
  formData: FormData
): Promise<ActionResult<Array<{ url: string; thumbnailUrl: string; width: number; height: number }>>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_upload_multiple", {});
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const files = formData.getAll("files") as File[];
    if (!files || files.length === 0) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "ファイルが選択されていません" } };
    }

    if (files.length > 10) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "一度にアップロードできるのは10枚までです" } };
    }

    const results = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.includes(file.type)) continue;
      if (file.size > MAX_FILE_SIZE) continue;

      const fileFormData = new FormData();
      fileFormData.append("file", file);

      const result = await uploadPhoto(fileFormData);
      if (result.success && result.data) {
        results.push(result.data);
      }
    }

    if (results.length === 0) {
      return { success: false, error: { code: 'VALIDATION_ERROR', message: "アップロードできるファイルがありませんでした" } };
    }

    logger.info({ userId: session.user.id, count: results.length }, "Multiple photos uploaded");
    return { success: true, data: results };
  } catch (error) {
    logger.error({ error }, "Failed to upload multiple photos");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "写真のアップロードに失敗しました" } };
  }
}
