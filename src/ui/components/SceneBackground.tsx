// Backgrounds (section 4.4): base scene + slow parallax layers, aurora and snow.
// Every layer is optional; missing files simply aren't drawn (CSS gradient fallback).
import { assetUrl } from '../assets/manifest';

const FLAKES = Array.from({ length: 36 }, (_, i) => ({
  left: (i * 37) % 100,
  size: 6 + ((i * 13) % 10),
  dur: 9 + ((i * 7) % 9),
  delay: -((i * 11) % 17),
  drift: ((i * 5) % 7) - 3,
}));

export function SceneBackground({ scene }: { scene: 'menu' | 'game' }) {
  const base = assetUrl(scene === 'menu' ? 'bg_menu' : 'bg_game');
  const far = assetUrl('bg_layer_far');
  const near = assetUrl('bg_layer_near');
  const aurora = assetUrl('bg_aurora');
  const snow = assetUrl('fx_snowflake');
  return (
    <div className="scene" aria-hidden>
      {base && <div className="scene-base" style={{ backgroundImage: `url(${base})` }} />}
      {aurora && scene === 'menu' && (
        <div className="scene-aurora" style={{ backgroundImage: `url(${aurora})` }} />
      )}
      {far && <div className="scene-layer far" style={{ backgroundImage: `url(${far})` }} />}
      {near && <div className="scene-layer near" style={{ backgroundImage: `url(${near})` }} />}
      {snow &&
        scene === 'menu' &&
        FLAKES.map((f, i) => (
          <img
            key={i}
            className="flake"
            src={snow}
            alt=""
            style={{
              left: `${f.left}%`,
              width: f.size,
              height: f.size,
              animationDuration: `${f.dur}s`,
              animationDelay: `${f.delay}s`,
              ['--drift' as string]: `${f.drift * 20}px`,
            }}
          />
        ))}
    </div>
  );
}
