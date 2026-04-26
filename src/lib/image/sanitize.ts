import "server-only";
import sharp, { type Sharp } from "sharp";

// The sharp factory accepts a union of buffer/path/stream types that has
// shifted between 0.33 and 0.34. Deriving the parameter type keeps this
// helper portable across the two versions the fleet currently mixes.
type SharpInput = Parameters<typeof sharp>[0];

/**
 * Strip EXIF / IPTC / XMP metadata from an image while preserving its
 * visual orientation.
 *
 * **Why both steps matter**:
 *   - JPEG orientation is stored in the EXIF `Orientation` tag. If we strip
 *     metadata *without* first applying the rotation, portraits taken on
 *     iOS Safari render sideways — the file contains landscape pixels plus
 *     a "rotate 90°" hint that we just threw away.
 *   - `.rotate()` with no arguments consumes the orientation tag and
 *     rewrites the pixel buffer upright. After that, the default Sharp
 *     output behavior (which drops metadata) is safe.
 *   - Do **NOT** chain `.withMetadata(...)` anywhere after this helper —
 *     that re-attaches the source EXIF (including GPS coordinates, camera
 *     serial, and capture timestamp) and defeats the whole purpose.
 *
 * **Why this lives in its own module**:
 *   - A canonical guard (`scripts/lint-exif.mjs`) flags raw `sharp(...)`
 *     pipelines that emit files/buffers without `.rotate()` in the chain.
 *   - Going through `sanitize()` is the single enforcement point so future
 *     devs don't have to remember the two-step dance.
 */
export function sanitize(input: SharpInput): Sharp {
  return sharp(input).rotate();
}
