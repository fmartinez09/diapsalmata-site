import fs from 'node:fs';
import path from 'node:path';
import type { MediaSlotConfig, ResolvedMediaSlot } from '../data/media';

const VIDEO_DIR = path.resolve(process.cwd(), 'public', 'media', 'videos');
const PUBLIC_PREFIX = '/media/videos';

function existingPublicPath(filename: string): string | undefined {
  const fullPath = path.join(VIDEO_DIR, filename);
  return fs.existsSync(fullPath) ? `${PUBLIC_PREFIX}/${filename}` : undefined;
}

export function resolveMediaSlot(slot: MediaSlotConfig): ResolvedMediaSlot {
  const mp4 = existingPublicPath(`${slot.basename}.mp4`);
  const webm = existingPublicPath(`${slot.basename}.webm`);
  const poster = existingPublicPath(`${slot.basename}.webp`);

  return {
    ...slot,
    mp4,
    webm,
    poster,
    hasVideo: Boolean(mp4 || webm)
  };
}

export function resolveMediaList(slots: MediaSlotConfig[]): ResolvedMediaSlot[] {
  return slots.map(resolveMediaSlot);
}

export function resolveMediaMap<T extends Record<string, MediaSlotConfig>>(
  map: T
): Record<keyof T, ResolvedMediaSlot> {
  const out = {} as Record<keyof T, ResolvedMediaSlot>;
  for (const key of Object.keys(map) as Array<keyof T>) {
    out[key] = resolveMediaSlot(map[key]);
  }
  return out;
}
