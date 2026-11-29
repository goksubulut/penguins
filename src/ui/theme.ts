// Section 4.7: colour and font tokens. Values come from public/assets/theme.json;
// these defaults are used if the file is missing or incomplete.
import assetList from 'virtual:asset-list';

export const DEFAULT_COLORS = {
  'team-blue': '#1A0A76',
  'team-blue-light': '#C4D8F9',
  'team-red': '#670626',
  'team-red-light': '#FFBDC5',
  accent: '#F5C66B',
  'best-path': '#3E9C7E',
  pruned: '#9AA5B1',
  'ice-100': '#F3FAFD',
  'ice-300': '#B9DCEC',
  'sea-700': '#1D5C85',
  'sea-900': '#0B2E45',
  'text-900': '#1B1E3C',
  'text-500': '#5E6A86',
  'panel-bg': 'rgba(247, 251, 253, 0.9)',
};
export type ColorToken = keyof typeof DEFAULT_COLORS;

export const DEFAULT_FONTS = { heading: 'Fredoka', body: 'Nunito' };

/** Live colour values (updated once theme.json is loaded). Use CSS vars where possible. */
export const colors: Record<ColorToken, string> = { ...DEFAULT_COLORS };

/** CSS variable reference for a token, e.g. cssVar('accent') → "var(--accent)". */
export const cssVar = (t: ColorToken): string => `var(--${t})`;

function apply(c: Record<string, string>, f: { heading: string; body: string }) {
  const root = document.documentElement.style;
  for (const [k, v] of Object.entries(c)) root.setProperty(`--${k}`, v);
  root.setProperty('--font-heading', `'${f.heading}', system-ui, sans-serif`);
  root.setProperty('--font-body', `'${f.body}', system-ui, sans-serif`);
}

export async function loadTheme(): Promise<void> {
  apply(colors, DEFAULT_FONTS);
  if (!assetList.includes('theme.json')) return;
  try {
    const res = await fetch(`${import.meta.env.BASE_URL}assets/theme.json`);
    const json = (await res.json()) as {
      colors?: Partial<Record<ColorToken, string>>;
      fonts?: Partial<typeof DEFAULT_FONTS>;
    };
    Object.assign(colors, json.colors ?? {});
    apply(colors, { ...DEFAULT_FONTS, ...json.fonts });
  } catch {
    // keep defaults
  }
}
