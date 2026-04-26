import "server-only";
import { S3Client, PutObjectCommand, GetObjectCommand } from "@aws-sdk/client-s3";
import { createHash } from "node:crypto";

const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;
const R2_ENDPOINT = process.env.R2_ENDPOINT;
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;

export const R2_ENABLED = Boolean(
  R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME && R2_ENDPOINT,
);

let cachedClient: S3Client | null = null;

function getClient(): S3Client {
  if (!R2_ENABLED) {
    throw new Error(
      "R2 is not configured. Set R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET_NAME, R2_ENDPOINT.",
    );
  }
  if (!cachedClient) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint: R2_ENDPOINT,
      // MinIO などローカル S3 互換ではパス形式 URL が必要
      forcePathStyle: true,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID!,
        secretAccessKey: R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedClient;
}

function publicUrl(key: string): string {
  if (R2_PUBLIC_URL) {
    return `${R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
  }
  return `${R2_ENDPOINT!.replace(/\/$/, "")}/${R2_BUCKET_NAME}/${key}`;
}

interface UploadParams {
  key: string;
  body: Buffer;
  contentType: string;
  cacheControl?: string;
}

export async function uploadToR2({
  key,
  body,
  contentType,
  cacheControl = "public, max-age=31536000, immutable",
}: UploadParams): Promise<string> {
  const client = getClient();
  await client.send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME!,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: cacheControl,
    }),
  );
  return publicUrl(key);
}

export async function getObjectBuffer(key: string): Promise<Buffer> {
  const client = getClient();
  const response = await client.send(
    new GetObjectCommand({ Bucket: R2_BUCKET_NAME!, Key: key }),
  );
  if (!response.Body) throw new Error(`Empty response body for key: ${key}`);
  const chunks: Uint8Array[] = [];
  for await (const chunk of response.Body as AsyncIterable<Uint8Array>) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** R2 の公開 URL からオブジェクトキーを逆引きする。一致しない場合は null。 */
export function keyFromPublicUrl(url: string): string | null {
  if (!R2_ENABLED) return null;
  const base = R2_PUBLIC_URL
    ? R2_PUBLIC_URL.replace(/\/$/, "")
    : `${R2_ENDPOINT!.replace(/\/$/, "")}/${R2_BUCKET_NAME}`;
  if (!url.startsWith(base + "/")) return null;
  return url.slice(base.length + 1);
}

interface UploadPhotoParams {
  userId: string;
  buffer: Buffer;
  contentType: string;
  suffix?: string;
}

/** SHA1 ハッシュキーで photos/{userId}/[suffix-]{hash}.{ext} にアップロードする。 */
export async function uploadPhotoToR2({
  userId,
  buffer,
  contentType,
  suffix,
}: UploadPhotoParams): Promise<string> {
  const hash = createHash("sha1").update(buffer).digest("hex").slice(0, 12);
  const ext =
    contentType === "image/png"
      ? "png"
      : contentType === "image/webp"
        ? "webp"
        : contentType === "image/gif"
          ? "gif"
          : "jpg";
  const key = `photos/${userId}/${suffix ? suffix + "-" : ""}${hash}.${ext}`;
  return uploadToR2({ key, body: buffer, contentType });
}
