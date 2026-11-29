// Resolves a manifest key to a delivered file under public/assets, or null (→ placeholder).
import assetList from 'virtual:asset-list';
import { ASSETS } from './specs';

export { ASSETS } from './specs';
export type { AssetSpec } from './specs';

const EXTS = ['svg', 'png', 'webp'];
const present = new Set(assetList);
const base = `${import.meta.env.BASE_URL}assets/`;
const dirOf = new Map(ASSETS.map((a) => [a.key, a.dir]));

function lookup(dir: string, name: string): string | null {
  for (const e of EXTS) {
    const p = `${dir}/${name}.${e}`;
    if (present.has(p)) return base + p;
  }
  return null;
}

/** URL of a delivered file for `key`, or null → draw the placeholder. */
export const assetUrl = (key: string): string | null => lookup(dirOf.get(key) ?? '', key);

export const hasAsset = (key: string): boolean => assetUrl(key) !== null;

/**
 * Frames of an animation: separate files `key_1`, `key_2`, … or a single horizontal
 * strip `key` (frame count from the spec). null → placeholder animation.
 */
export function assetFrames(
  key: string,
): { frames: string[] } | { strip: string; count: number } | null {
  const dir = dirOf.get(key) ?? '';
  const frames: string[] = [];
  for (let i = 1; i <= 12; i++) {
    const u = lookup(dir, `${key}_${i}`);
    if (!u) break;
    frames.push(u);
  }
  if (frames.length) return { frames };
  const strip = assetUrl(key);
  const count = ASSETS.find((a) => a.key === key)?.frames ?? 1;
  return strip ? { strip, count } : null;
}
