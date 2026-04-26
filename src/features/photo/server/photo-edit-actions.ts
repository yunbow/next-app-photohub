"use server";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import sharp from "sharp";
import { writeFile, readFile, mkdir } from "fs/promises";
import { join, resolve, relative, sep } from "path";
import { existsSync } from "fs";
import { sanitize } from "@/lib/image/sanitize";
import { R2_ENABLED, uploadPhotoToR2, getObjectBuffer, keyFromPublicUrl } from "@/lib/storage/r2";
import { getUserPlan } from "@/lib/get-user-plan";
import { canUsePhotoEditor } from "@/lib/plan-features";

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

function resolveSafeImagePath(imageUrl: string): string | null {
  const publicDir = resolve(process.cwd(), "public");
  const candidate = resolve(publicDir, imageUrl.replace(/^\/+/, ""));
  const rel = relative(publicDir, candidate);
  if (rel.startsWith("..") || rel.startsWith(sep) || resolve(publicDir, rel) !== candidate) {
    return null;
  }
  if (!existsSync(candidate)) return null;
  return candidate;
}

/** R2 URL またはローカルパスから画像バッファを取得する。 */
async function getSourceImageBuffer(imageUrl: string): Promise<Buffer | null> {
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    if (!R2_ENABLED) return null;
    const key = keyFromPublicUrl(imageUrl);
    if (key) return getObjectBuffer(key);
    // キーが逆引きできない場合は HTTP fetch にフォールバック
    const res = await fetch(imageUrl);
    if (!res.ok) return null;
    return Buffer.from(await res.arrayBuffer());
  }
  const imagePath = resolveSafeImagePath(imageUrl);
  if (!imagePath) return null;
  return readFile(imagePath);
}

/** 編集済み画像バッファを R2 またはローカルに保存して URL を返す。 */
async function saveEditResult(userId: string, buffer: Buffer, suffix: string): Promise<string> {
  if (R2_ENABLED) {
    return uploadPhotoToR2({ userId, buffer, contentType: "image/jpeg", suffix: `edited-${suffix}` });
  }
  const outputDir = join(process.cwd(), "public", "uploads", "edited");
  if (!existsSync(outputDir)) await mkdir(outputDir, { recursive: true });
  const filename = `${Date.now()}-${suffix}.jpg`;
  await writeFile(join(outputDir, filename), buffer);
  return `/uploads/edited/${filename}`;
}

export type PhotoEditOperation =
  | { kind: "filter"; name: "grayscale" | "sepia" | "blur" | "sharpen"; strength?: number }
  | { kind: "rotate"; angle: number };

export async function saveEditedPhoto(
  imageUrl: string,
  operations: PhotoEditOperation[]
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_save_edited", { imageUrl });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const plan = await getUserPlan(session.user.id);
    if (!canUsePhotoEditor(plan)) {
      logSecurityEvent("plan_restricted_photo_edit", { userId: session.user.id, plan });
      return { success: false, error: { code: 'FORBIDDEN', message: "写真編集はPremiumプラン専用の機能です。" } };
    }

    const sourceBuffer = await getSourceImageBuffer(imageUrl);
    if (!sourceBuffer) {
      return { success: false, error: { code: 'NOT_FOUND', message: "画像が見つかりません" } };
    }

    let image = sanitize(sourceBuffer);

    for (const op of operations) {
      if (op.kind === "filter") {
        switch (op.name) {
          case "grayscale":
            image = image.grayscale();
            break;
          case "sepia":
            image = image.tint({ r: 112, g: 66, b: 20 });
            break;
          case "blur": {
            const sigma = Math.min(50, Math.max(0.3, op.strength ?? 5));
            image = image.blur(sigma);
            break;
          }
          case "sharpen":
            image = image.sharpen();
            break;
        }
      } else if (op.kind === "rotate") {
        const angle = ((op.angle % 360) + 360) % 360;
        if (angle !== 0) image = image.rotate(angle);
      }
    }

    const outputBuffer = await image.jpeg({ quality: 90 }).toBuffer();
    const url = await saveEditResult(session.user.id, outputBuffer, session.user.id);

    logger.info({ userId: session.user.id, opCount: operations.length, url }, "Photo edits saved");
    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl }, "Failed to save edited photo");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "編集の保存に失敗しました" } };
  }
}

export async function applyFilter(
  imageUrl: string,
  filter: "grayscale" | "sepia" | "blur" | "sharpen"
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_filter_apply", { imageUrl, filter });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const sourceBuffer = await getSourceImageBuffer(imageUrl);
    if (!sourceBuffer) {
      return { success: false, error: { code: 'NOT_FOUND', message: "画像が見つかりません" } };
    }

    let image = sanitize(sourceBuffer);
    switch (filter) {
      case "grayscale": image = image.grayscale(); break;
      case "sepia": image = image.tint({ r: 112, g: 66, b: 20 }); break;
      case "blur": image = image.blur(5); break;
      case "sharpen": image = image.sharpen(); break;
    }

    const outputBuffer = await image.jpeg({ quality: 90 }).toBuffer();
    const url = await saveEditResult(session.user.id, outputBuffer, filter);

    logger.info({ userId: session.user.id, filter, url }, "Filter applied");
    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl, filter }, "Failed to apply filter");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "フィルターの適用に失敗しました" } };
  }
}

export async function cropImage(
  imageUrl: string,
  x: number,
  y: number,
  width: number,
  height: number
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_crop", { imageUrl });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const sourceBuffer = await getSourceImageBuffer(imageUrl);
    if (!sourceBuffer) {
      return { success: false, error: { code: 'NOT_FOUND', message: "画像が見つかりません" } };
    }

    const outputBuffer = await sanitize(sourceBuffer)
      .extract({ left: Math.round(x), top: Math.round(y), width: Math.round(width), height: Math.round(height) })
      .jpeg({ quality: 90 })
      .toBuffer();

    const url = await saveEditResult(session.user.id, outputBuffer, "cropped");
    logger.info({ userId: session.user.id, url }, "Image cropped");
    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl }, "Failed to crop image");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "画像のトリミングに失敗しました" } };
  }
}

export async function rotateImage(
  imageUrl: string,
  angle: number
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_rotate", { imageUrl });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const sourceBuffer = await getSourceImageBuffer(imageUrl);
    if (!sourceBuffer) {
      return { success: false, error: { code: 'NOT_FOUND', message: "画像が見つかりません" } };
    }

    const outputBuffer = await sharp(sourceBuffer).rotate(angle).jpeg({ quality: 90 }).toBuffer();
    const url = await saveEditResult(session.user.id, outputBuffer, "rotated");
    logger.info({ userId: session.user.id, angle, url }, "Image rotated");
    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl, angle }, "Failed to rotate image");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "画像の回転に失敗しました" } };
  }
}

export async function resizeImage(
  imageUrl: string,
  width: number,
  height?: number
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_resize", { imageUrl });
      return { success: false, error: { code: 'UNAUTHORIZED', message: "認証が必要です" } };
    }

    const sourceBuffer = await getSourceImageBuffer(imageUrl);
    if (!sourceBuffer) {
      return { success: false, error: { code: 'NOT_FOUND', message: "画像が見つかりません" } };
    }

    const outputBuffer = await sanitize(sourceBuffer)
      .resize(Math.round(width), height ? Math.round(height) : undefined, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 90 })
      .toBuffer();

    const url = await saveEditResult(session.user.id, outputBuffer, "resized");
    logger.info({ userId: session.user.id, width, height, url }, "Image resized");
    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl, width, height }, "Failed to resize image");
    return { success: false, error: { code: 'INTERNAL_ERROR', message: "画像のリサイズに失敗しました" } };
  }
}
