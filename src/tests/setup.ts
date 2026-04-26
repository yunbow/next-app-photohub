import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

process.env.NODE_ENV ??= "test";
process.env.DATABASE_URL ??= "file:./test.db";
process.env.NEXTAUTH_SECRET ??=
  "test-secret-key-must-be-at-least-32-chars-long";
process.env.NEXTAUTH_URL ??= "http://localhost:3000";

vi.mock("server-only", () => ({}));

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
  unstable_cache: <T extends (...args: unknown[]) => unknown>(fn: T) => fn,
}));
