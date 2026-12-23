// Which image draws a character in a pose: penguin files, or the seal's for the Fok level.
import type { Player } from '../../engine';
import { assetUrl } from '../assets/manifest';
import type { Pose } from './Penguin';

/** Which character stands for a side: the Fok level plays as a seal. */
export type Species = 'penguin' | 'seal';

export function fileFor(player: Player, pose: Pose, species: Species = 'penguin'): string | null {
  if (species === 'seal') {
    const key = pose === 'ghost' ? `seal_ghost_${player}` : `seal_${player}_${pose}`;
    const seal =
      assetUrl(key) ??
      (pose === 'think' || pose === 'smug' || pose === 'blink'
        ? assetUrl(`seal_${player}_idle`)
        : null);
    if (seal) return seal;
  }
  if (pose === 'ghost') return assetUrl(`penguin_ghost_${player}`);
  const direct = assetUrl(`penguin_${player}_${pose}`);
  if (direct) return direct;
  // Fallbacks for optional poses
  if (pose === 'think' || pose === 'smug' || pose === 'blink')
    return assetUrl(`penguin_${player}_idle`);
  return null;
}

/** Avatar image for a side (turn badge etc.): the seal's idle pose for Fok. */
export const characterUrl = (player: Player, species: Species = 'penguin'): string | null =>
  fileFor(player, 'idle', species);
