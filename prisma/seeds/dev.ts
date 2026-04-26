import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { seedCommon } from "./common";

// Inline R2 client — we deliberately don't import src/lib/storage/r2.ts here
// because that module pulls in `server-only`, which throws when loaded outside
// the Next.js bundler (e.g. under tsx).
const R2_ACCESS_KEY_ID = process.env.R2_ACCESS_KEY_ID;
const R2_SECRET_ACCESS_KEY = process.env.R2_SECRET_ACCESS_KEY;
const R2_BUCKET_NAME = process.env.R2_BUCKET_NAME;
const R2_ENDPOINT = process.env.R2_ENDPOINT;
const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL;
const R2_ENABLED = Boolean(
  R2_ACCESS_KEY_ID && R2_SECRET_ACCESS_KEY && R2_BUCKET_NAME && R2_ENDPOINT,
);

let cachedR2Client: S3Client | null = null;
function getR2Client(): S3Client {
  if (!cachedR2Client) {
    cachedR2Client = new S3Client({
      region: "auto",
      endpoint: R2_ENDPOINT,
      forcePathStyle: true,
      credentials: {
        accessKeyId: R2_ACCESS_KEY_ID!,
        secretAccessKey: R2_SECRET_ACCESS_KEY!,
      },
    });
  }
  return cachedR2Client;
}

function r2PublicUrl(key: string): string {
  if (R2_PUBLIC_URL) return `${R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`;
  return `${R2_ENDPOINT!.replace(/\/$/, "")}/${R2_BUCKET_NAME}/${key}`;
}

async function uploadToR2(key: string, body: Buffer, contentType: string): Promise<string> {
  await getR2Client().send(
    new PutObjectCommand({
      Bucket: R2_BUCKET_NAME!,
      Key: key,
      Body: body,
      ContentType: contentType,
      CacheControl: "public, max-age=31536000, immutable",
    }),
  );
  return r2PublicUrl(key);
}

const HASH_ROUNDS = 10;

const USERS = [
  {
    email: "alice@example.com",
    username: "alice",
    name: "Alice",
    password: "password123",
    bio: "Photography lover. Nature & travel.",
    plan: "premium",
  },
  {
    email: "bob@example.com",
    username: "bob",
    name: "Bob",
    password: "password123",
    bio: "Street photographer based in Tokyo.",
    plan: "free",
  },
  {
    email: "charlie@example.com",
    username: "charlie",
    name: "Charlie",
    password: "password123",
    bio: "Architecture and cityscape enthusiast.",
    plan: "basic",
  },
] as const;

type SeedPhoto = {
  seedKey: string;
  caption: string;
  location: string;
  tags: readonly string[];
};

const ALICE_PHOTOS: readonly SeedPhoto[] = [
  { seedKey: "alice1", caption: "Morning mist in the mountains", location: "Alps, Switzerland", tags: ["nature", "travel"] },
  { seedKey: "alice2", caption: "Golden hour at the beach", location: "Malibu, CA", tags: ["sunset", "travel"] },
  { seedKey: "alice3", caption: "Autumn forest path", location: "Nikko, Japan", tags: ["nature", "street"] },
];

const CHARLIE_PHOTOS: readonly SeedPhoto[] = [
  { seedKey: "charlie1", caption: "Modernist facade reflections", location: "Barcelona, Spain", tags: ["architecture", "city"] },
  { seedKey: "charlie2", caption: "Skyline at blue hour", location: "New York, NY", tags: ["city", "sunset"] },
  { seedKey: "charlie3", caption: "Quiet alleyway portrait", location: "Lisbon, Portugal", tags: ["portrait", "street"] },
];

const BOB_PHOTOS: readonly SeedPhoto[] = [
  { seedKey: "bob1", caption: "Shibuya crossing at night", location: "Tokyo, Japan", tags: ["city", "street"] },
  { seedKey: "bob2", caption: "Ramen shop reflections", location: "Shinjuku, Tokyo", tags: ["food", "city"] },
  { seedKey: "bob3", caption: "Tokyo Tower silhouette", location: "Minato, Tokyo", tags: ["city", "architecture"] },
];

async function upsertUser(
  prisma: PrismaClient,
  u: (typeof USERS)[number],
): Promise<string> {
  const hashed = await bcrypt.hash(u.password, HASH_ROUNDS);
  const user = await prisma.user.upsert({
    where: { email: u.email },
    update: {},
    create: {
      email: u.email,
      username: u.username,
      name: u.name,
      password: hashed,
      bio: u.bio,
    },
  });
  await prisma.subscription.upsert({
    where: { userId: user.id },
    update: { plan: u.plan },
    create: { userId: user.id, plan: u.plan },
  });
  console.log(`  [dev] upserted user: ${u.email} (plan=${u.plan})`);
  return user.id;
}

async function fetchPicsum(seed: string, width: number, height: number): Promise<Buffer> {
  const url = `https://picsum.photos/seed/${seed}/${width}/${height}`;
  const res = await fetch(url, { redirect: "follow" });
  if (!res.ok) {
    throw new Error(`Failed to fetch ${url}: ${res.status} ${res.statusText}`);
  }
  return Buffer.from(await res.arrayBuffer());
}

async function uploadSeedPhoto(
  userId: string,
  seedKey: string,
): Promise<{ imageUrl: string; thumbnailUrl: string }> {
  const [full, thumb] = await Promise.all([
    fetchPicsum(seedKey, 800, 600),
    fetchPicsum(seedKey, 400, 300),
  ]);
  const imageUrl = await uploadToR2(
    `photos/${userId}/seed-${seedKey}.jpg`,
    full,
    "image/jpeg",
  );
  const thumbnailUrl = await uploadToR2(
    `photos/${userId}/seed-${seedKey}-thumb.jpg`,
    thumb,
    "image/jpeg",
  );
  return { imageUrl, thumbnailUrl };
}

async function ensurePhoto(
  prisma: PrismaClient,
  userId: string,
  p: SeedPhoto,
  tagMap: Record<string, string>,
): Promise<string> {
  const existing = await prisma.photo.findFirst({
    where: { userId, caption: p.caption },
  });

  // Already migrated to R2 — nothing to do.
  if (existing && !existing.imageUrl.includes("picsum.photos")) {
    return existing.id;
  }

  const { imageUrl, thumbnailUrl } = await uploadSeedPhoto(userId, p.seedKey);

  if (existing) {
    // Backfill: photo was previously seeded with a direct picsum URL.
    await prisma.photo.update({
      where: { id: existing.id },
      data: { imageUrl, thumbnailUrl },
    });
    console.log(`  [dev] migrated picsum→R2: ${p.seedKey}`);
    return existing.id;
  }

  const photo = await prisma.photo.create({
    data: {
      caption: p.caption,
      imageUrl,
      thumbnailUrl,
      location: p.location,
      userId,
      tags: {
        create: p.tags
          .filter((t) => tagMap[t])
          .map((t) => ({ tagId: tagMap[t] })),
      },
    },
  });
  return photo.id;
}

export async function seedDev(prisma: PrismaClient): Promise<void> {
  await seedCommon(prisma);

  if (!R2_ENABLED) {
    throw new Error(
      "R2 is not configured. Set R2_ACCESS_KEY_ID / R2_SECRET_ACCESS_KEY / R2_BUCKET_NAME / R2_ENDPOINT (see .env.example) before running the dev seed — picsum images are uploaded to R2 instead of being referenced directly.",
    );
  }

  const aliceId = await upsertUser(prisma, USERS[0]);
  const bobId = await upsertUser(prisma, USERS[1]);
  const charlieId = await upsertUser(prisma, USERS[2]);

  const tagMap: Record<string, string> = Object.fromEntries(
    (await prisma.tag.findMany()).map((t) => [t.name, t.id]),
  );

  const alicePhotoIds: string[] = [];
  for (const p of ALICE_PHOTOS) {
    alicePhotoIds.push(await ensurePhoto(prisma, aliceId, p, tagMap));
  }
  console.log(`  [dev] ensured ${alicePhotoIds.length} photos for alice`);

  const bobPhotoIds: string[] = [];
  for (const p of BOB_PHOTOS) {
    bobPhotoIds.push(await ensurePhoto(prisma, bobId, p, tagMap));
  }
  console.log(`  [dev] ensured ${bobPhotoIds.length} photos for bob`);

  const charliePhotoIds: string[] = [];
  for (const p of CHARLIE_PHOTOS) {
    charliePhotoIds.push(await ensurePhoto(prisma, charlieId, p, tagMap));
  }
  console.log(`  [dev] ensured ${charliePhotoIds.length} photos for charlie`);

  // Comments
  const comments = [
    { userId: aliceId, photoId: bobPhotoIds[0], content: "Amazing shot! Love the energy." },
    { userId: aliceId, photoId: bobPhotoIds[1], content: "That ramen looks delicious!" },
    { userId: bobId, photoId: alicePhotoIds[0], content: "Stunning landscape, where exactly?" },
    { userId: bobId, photoId: alicePhotoIds[2], content: "Nikko in autumn is magical." },
    { userId: charlieId, photoId: alicePhotoIds[1], content: "Golden hour magic!" },
    { userId: charlieId, photoId: bobPhotoIds[2], content: "Love the silhouette composition." },
    { userId: aliceId, photoId: charliePhotoIds[0], content: "Beautiful facade work." },
    { userId: bobId, photoId: charliePhotoIds[1], content: "Blue hour skylines never get old." },
  ];
  for (const c of comments) {
    const exists = await prisma.comment.findFirst({ where: c });
    if (!exists) await prisma.comment.create({ data: c });
  }
  console.log(`  [dev] ensured ${comments.length} comments`);

  // Likes
  const likes = [
    { userId: aliceId, photoId: bobPhotoIds[0] },
    { userId: aliceId, photoId: bobPhotoIds[2] },
    { userId: bobId, photoId: alicePhotoIds[0] },
    { userId: bobId, photoId: alicePhotoIds[1] },
    { userId: charlieId, photoId: alicePhotoIds[2] },
    { userId: charlieId, photoId: bobPhotoIds[1] },
    { userId: aliceId, photoId: charliePhotoIds[0] },
    { userId: bobId, photoId: charliePhotoIds[2] },
  ];
  for (const l of likes) {
    await prisma.like.upsert({
      where: { userId_photoId: l },
      update: {},
      create: l,
    });
  }
  console.log(`  [dev] upserted ${likes.length} likes`);

  // Follows: mutual among all three
  const follows = [
    { followerId: aliceId, followingId: bobId },
    { followerId: bobId, followingId: aliceId },
    { followerId: aliceId, followingId: charlieId },
    { followerId: charlieId, followingId: aliceId },
    { followerId: bobId, followingId: charlieId },
    { followerId: charlieId, followingId: bobId },
  ];
  for (const f of follows) {
    await prisma.follow.upsert({
      where: { followerId_followingId: f },
      update: {},
      create: f,
    });
  }
  console.log(`  [dev] upserted ${follows.length} follows`);
}
