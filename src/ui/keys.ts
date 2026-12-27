// Global keyboard shortcuts must not steal keys that a focused control already handles.

interface KeyTarget {
  closest?: (selector: string) => unknown;
}

/**
 * True when the focused element handles `key` itself: a text field or select keeps all its
 * keys, the range input keeps the keys that move it, and Space presses a focused button or
 * checkbox. A checkbox keeps the focus after a click, so the other shortcuts must still work.
 */
export function controlOwnsKey(target: EventTarget | KeyTarget | null, key: string): boolean {
  const t = target as KeyTarget | null;
  if (!t?.closest) return false;
  if (t.closest('input[type="checkbox"]')) return key === ' ';
  if (t.closest('input[type="range"]')) return key !== ' ';
  if (t.closest('input, select, textarea, [contenteditable="true"]')) return true;
  return key === ' ' && !!t.closest('button, [role="button"]');
}
