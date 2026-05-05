import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { seedCommon } from "./common";

const HASH_ROUNDS = 10;

const USERS = [
  {
    email: "alice@example.com",
    username: "alice",
    name: "Alice",
    password: "password123",
    bio: "Photography lover. Nature & travel.",
  },
  {
    email: "bob@example.com",
    username: "bob",
    name: "Bob",
    password: "password123",
    bio: "Street photographer based in Tokyo.",
  },
] as const;

const ALICE_PHOTOS = [
  {
    caption: "Morning mist in the mountains",
    imageUrl: "https://picsum.photos/seed/alice1/800/600",
    thumbnailUrl: "https://picsum.photos/seed/alice1/400/300",
    location: "Alps, Switzerland",
    tags: ["nature", "travel"],
  },
  {
    caption: "Golden hour at the beach",
    imageUrl: "https://picsum.photos/seed/alice2/800/600",
    thumbnailUrl: "https://picsum.photos/seed/alice2/400/300",
    location: "Malibu, CA",
    tags: ["sunset", "travel"],
  },
  {
    caption: "Autumn forest path",
    imageUrl: "https://picsum.photos/seed/alice3/800/600",
    thumbnailUrl: "https://picsum.photos/seed/alice3/400/300",
    location: "Nikko, Japan",
    tags: ["nature", "street"],
  },
] as const;

const BOB_PHOTOS = [
  {
    caption: "Shibuya crossing at night",
    imageUrl: "https://picsum.photos/seed/bob1/800/600",
    thumbnailUrl: "https://picsum.photos/seed/bob1/400/300",
    location: "Tokyo, Japan",
    tags: ["city", "street"],
  },
  {
    caption: "Ramen shop reflections",
    imageUrl: "https://picsum.photos/seed/bob2/800/600",
    thumbnailUrl: "https://picsum.photos/seed/bob2/400/300",
    location: "Shinjuku, Tokyo",
    tags: ["food", "city"],
  },
  {
    caption: "Tokyo Tower silhouette",
    imageUrl: "https://picsum.photos/seed/bob3/800/600",
    thumbnailUrl: "https://picsum.photos/seed/bob3/400/300",
    location: "Minato, Tokyo",
    tags: ["city", "architecture"],
  },
] as const;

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
  console.log(`  [dev] upserted user: ${u.email}`);
  return user.id;
}

async function ensurePhoto(
  prisma: PrismaClient,
  userId: string,
  p: { caption: string; imageUrl: string; thumbnailUrl: string; location: string; tags: readonly string[] },
  tagMap: Record<string, string>,
): Promise<string> {
  const existing = await prisma.photo.findFirst({
    where: { userId, imageUrl: p.imageUrl },
  });
  if (existing) return existing.id;

  const photo = await prisma.photo.create({
    data: {
      caption: p.caption,
      imageUrl: p.imageUrl,
      thumbnailUrl: p.thumbnailUrl,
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

  const aliceId = await upsertUser(prisma, USERS[0]);
  const bobId = await upsertUser(prisma, USERS[1]);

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

  // Comments
  const comments = [
    { userId: aliceId, photoId: bobPhotoIds[0], content: "Amazing shot! Love the energy." },
    { userId: aliceId, photoId: bobPhotoIds[1], content: "That ramen looks delicious!" },
    { userId: bobId, photoId: alicePhotoIds[0], content: "Stunning landscape, where exactly?" },
    { userId: bobId, photoId: alicePhotoIds[2], content: "Nikko in autumn is magical." },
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
  ];
  for (const l of likes) {
    await prisma.like.upsert({
      where: { userId_photoId: l },
      update: {},
      create: l,
    });
  }
  console.log(`  [dev] upserted ${likes.length} likes`);

  // Follows: mutual
  const follows = [
    { followerId: aliceId, followingId: bobId },
    { followerId: bobId, followingId: aliceId },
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
