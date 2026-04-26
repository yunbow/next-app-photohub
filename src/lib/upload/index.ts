import sharp from "sharp";
import { writeFile, mkdir } from "fs/promises";
import { join } from "path";
import { env } from "@/lib/config/env";
import { sanitize } from "@/lib/image/sanitize";

export async function processAndSaveImage(
  file: File,
  userId: string
): Promise<{ imageUrl: string; thumbnailUrl: string; width: number; height: number }> {
  const bytes = await file.arrayBuffer();
  const buffer = Buffer.from(bytes);

  // Read dimensions before the pixel buffer is rotated. `metadata()` only
  // reads input, so no EXIF ever reaches the file system from this call.
  const metadata = await sharp(buffer).metadata();
  const width = metadata.width || 0;
  const height = metadata.height || 0;

  // Generate unique filename
  const timestamp = Date.now();
  const filename = `${userId}-${timestamp}.jpg`;
  const thumbnailFilename = `${userId}-${timestamp}-thumb.jpg`;

  // Ensure upload directory exists
  const uploadDir = join(process.cwd(), "public", "uploads");
  await mkdir(uploadDir, { recursive: true });

  // Process and save original image — sanitize() strips EXIF while
  // preserving orientation (see src/lib/image/sanitize.ts).
  const processedImage = await sanitize(buffer)
    .resize(2000, 2000, { fit: "inside", withoutEnlargement: true })
    .jpeg({ quality: 90 })
    .toBuffer();

  await writeFile(join(uploadDir, filename), processedImage);

  // Create and save thumbnail
  const thumbnail = await sanitize(buffer)
    .resize(400, 400, { fit: "cover" })
    .jpeg({ quality: 80 })
    .toBuffer();

  await writeFile(join(uploadDir, thumbnailFilename), thumbnail);

  return {
    imageUrl: `/uploads/${filename}`,
    thumbnailUrl: `/uploads/${thumbnailFilename}`,
    width,
    height,
  };
}
