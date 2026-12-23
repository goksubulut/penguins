// Global keyboard shortcuts must not steal keys that a focused control already handles.

interface KeyTarget {
  closest?: (selector: string) => unknown;
}

/**
 * True when the focused element handles `key` itself: form controls keep all their keys
 * (the range input already steps on ←/→, a select changes its value), and Space presses
 * a focused button.
 */
export function controlOwnsKey(target: EventTarget | KeyTarget | null, key: string): boolean {
  const t = target as KeyTarget | null;
  if (!t?.closest) return false;
  if (t.closest('input, select, textarea, [contenteditable="true"]')) return true;
  return key === ' ' && !!t.closest('button, [role="button"]');
}
