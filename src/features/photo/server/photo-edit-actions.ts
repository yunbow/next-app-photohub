"use server";

import { auth } from "@/lib/auth";
import { logger } from "@/lib/logger";
import type { ActionResult } from "@/lib/types/action-result";
import sharp from "sharp";
import { mkdir } from "fs/promises";
import { join, resolve, relative, sep } from "path";
import { existsSync } from "fs";
import { sanitize } from "@/lib/image/sanitize";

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

/**
 * `imageUrl` を public/ 配下の安全な絶対パスに解決する。
 * 相対パス ( .. 含み ) で public 外にエスケープする試みを拒否する。
 */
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

/**
 * クライアントから受け取る編集オペレーション（プレビューと一致する宣言的表現）。
 * 新規オペレーションはこの union に追加するだけでよい。
 */
export type PhotoEditOperation =
  | { kind: "filter"; name: "grayscale" | "sepia" | "blur" | "sharpen"; strength?: number }
  | { kind: "rotate"; angle: number };

/**
 * 複数のオペレーションを順に適用して 1 枚の画像を生成する。
 * クライアント側でプレビュー済みの一連の操作を「保存」押下時にまとめてサーバで確定適用する想定。
 */
export async function saveEditedPhoto(
  imageUrl: string,
  operations: PhotoEditOperation[]
): Promise<ActionResult<{ url: string }>> {
  try {
    const session = await getSession();
    if (!session?.user?.id) {
      logSecurityEvent("unauthorized_save_edited", { imageUrl });
      return { success: false, error: "認証が必要です" };
    }

    const imagePath = resolveSafeImagePath(imageUrl);
    if (!imagePath) {
      return { success: false, error: "画像が見つかりません" };
    }

    // Defense in depth: even though uploaded images are already sanitized,
    // going through sanitize() here is a no-op for clean inputs and makes
    // the guard's intent explicit. It also ensures any edited image that
    // somehow bypassed the upload path is still EXIF-stripped.
    let image = sanitize(imagePath);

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

    const outputDir = join(process.cwd(), "public", "uploads", "edited");
    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    const filename = `${Date.now()}-${session.user.id}.jpg`;
    const outputPath = join(outputDir, filename);
    await image.jpeg({ quality: 90 }).toFile(outputPath);

    const url = `/uploads/edited/${filename}`;
    logger.info(
      { userId: session.user.id, opCount: operations.length, url },
      "Photo edits saved"
    );

    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl }, "Failed to save edited photo");
    return { success: false, error: "編集の保存に失敗しました" };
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
      return { success: false, error: "認証が必要です" };
    }

    const imagePath = join(process.cwd(), "public", imageUrl.replace(/^\//, ""));
    
    if (!existsSync(imagePath)) {
      return { success: false, error: "画像が見つかりません" };
    }

    let image = sanitize(imagePath);

    switch (filter) {
      case "grayscale":
        image = image.grayscale();
        break;
      case "sepia":
        image = image.tint({ r: 112, g: 66, b: 20 });
        break;
      case "blur":
        image = image.blur(5);
        break;
      case "sharpen":
        image = image.sharpen();
        break;
    }

    const outputDir = join(process.cwd(), "public", "uploads", "edited");
    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    const filename = `${Date.now()}-${filter}.jpg`;
    const outputPath = join(outputDir, filename);
    
    await image.jpeg({ quality: 90 }).toFile(outputPath);

    const url = `/uploads/edited/${filename}`;
    logger.info({ userId: session.user.id, filter, url }, "Filter applied");

    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl, filter }, "Failed to apply filter");
    return { success: false, error: "フィルターの適用に失敗しました" };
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
      return { success: false, error: "認証が必要です" };
    }

    const imagePath = join(process.cwd(), "public", imageUrl.replace(/^\//, ""));
    
    if (!existsSync(imagePath)) {
      return { success: false, error: "画像が見つかりません" };
    }

    const outputDir = join(process.cwd(), "public", "uploads", "edited");
    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    const filename = `${Date.now()}-cropped.jpg`;
    const outputPath = join(outputDir, filename);

    await sanitize(imagePath)
      .extract({ left: Math.round(x), top: Math.round(y), width: Math.round(width), height: Math.round(height) })
      .jpeg({ quality: 90 })
      .toFile(outputPath);

    const url = `/uploads/edited/${filename}`;
    logger.info({ userId: session.user.id, url }, "Image cropped");

    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl }, "Failed to crop image");
    return { success: false, error: "画像のトリミングに失敗しました" };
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
      return { success: false, error: "認証が必要です" };
    }

    const imagePath = join(process.cwd(), "public", imageUrl.replace(/^\//, ""));
    
    if (!existsSync(imagePath)) {
      return { success: false, error: "画像が見つかりません" };
    }

    const outputDir = join(process.cwd(), "public", "uploads", "edited");
    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    const filename = `${Date.now()}-rotated.jpg`;
    const outputPath = join(outputDir, filename);

    await sharp(imagePath)
      .rotate(angle)
      .jpeg({ quality: 90 })
      .toFile(outputPath);

    const url = `/uploads/edited/${filename}`;
    logger.info({ userId: session.user.id, angle, url }, "Image rotated");

    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl, angle }, "Failed to rotate image");
    return { success: false, error: "画像の回転に失敗しました" };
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
      return { success: false, error: "認証が必要です" };
    }

    const imagePath = join(process.cwd(), "public", imageUrl.replace(/^\//, ""));
    
    if (!existsSync(imagePath)) {
      return { success: false, error: "画像が見つかりません" };
    }

    const outputDir = join(process.cwd(), "public", "uploads", "edited");
    if (!existsSync(outputDir)) {
      await mkdir(outputDir, { recursive: true });
    }

    const filename = `${Date.now()}-resized.jpg`;
    const outputPath = join(outputDir, filename);

    await sanitize(imagePath)
      .resize(Math.round(width), height ? Math.round(height) : undefined, {
        fit: "inside",
        withoutEnlargement: true,
      })
      .jpeg({ quality: 90 })
      .toFile(outputPath);

    const url = `/uploads/edited/${filename}`;
    logger.info({ userId: session.user.id, width, height, url }, "Image resized");

    return { success: true, data: { url } };
  } catch (error) {
    logger.error({ error, imageUrl, width, height }, "Failed to resize image");
    return { success: false, error: "画像のリサイズに失敗しました" };
  }
}
