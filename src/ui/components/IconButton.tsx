// Icons (section 4.6) are single-colour SVGs tinted with CSS via mask-image.
// Missing icon → emoji placeholder.
import type { ReactNode } from 'react';
import { assetUrl } from '../assets/manifest';

const EMOJI: Record<string, string> = {
  icon_undo: '↶',
  icon_restart: '⟳',
  icon_home: '⌂',
  icon_help: '?',
  icon_brain: '🧠',
  icon_ghost: '👻',
  icon_map: '🗺',
  icon_play: '▶',
  icon_pause: '⏸',
  icon_step: '⏭',
  icon_step_back: '⏮',
  icon_fast_forward: '⏩',
  icon_rewind: '⏪',
  icon_scissors: '✂',
  icon_node: '●',
  icon_depth: '↧',
  icon_clock: '⏱',
};

export function Icon({ name, size = 24 }: { name: string; size?: number }) {
  const url = assetUrl(name);
  if (!url) {
    return (
      <span
        className="icon icon-emoji"
        style={{ width: size, height: size, fontSize: size * 0.8 }}
        aria-hidden
      >
        {EMOJI[name] ?? '•'}
      </span>
    );
  }
  return (
    <span
      className="icon"
      aria-hidden
      style={{
        width: size,
        height: size,
        WebkitMaskImage: `url(${url})`,
        maskImage: `url(${url})`,
      }}
    />
  );
}

interface IconButtonProps {
  icon: string;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
  children?: ReactNode;
}

export function IconButton({ icon, label, onClick, active, disabled, children }: IconButtonProps) {
  return (
    <button
      className={`icon-btn${active ? ' active' : ''}`}
      onClick={onClick}
      disabled={disabled}
      title={label}
      aria-label={label}
      aria-pressed={active}
    >
      <Icon name={icon} />
      {children}
    </button>
  );
}
