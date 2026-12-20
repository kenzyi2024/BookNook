/**
 * Color themes. The paper, wood and type are the same in all of them; each has
 * its own ramp for buttons and accents, a cloth for the bar, an ink for headings
 * and six cloths for the spines of books (its own ramp, unless it lists them).
 */
export const THEMES = {
  lamplight: {
    label: 'Lamplight',
    swatch: '#6B2433',
    cloth: '#635B3C',
    heading: '#2C4733',
    chair: ['#2C4733', '#47654B'],
    spines: ['#2C4733', '#6B2433', '#635B3C', '#48686A', '#4C3526', '#8A4B35'],
    vars: {
      '--color-brand-50': '#F6ECDF', '--color-brand-100': '#EEDCCD', '--color-brand-200': '#D9B5AA',
      '--color-brand-300': '#BC8283', '--color-brand-400': '#97505B', '--color-brand-500': '#6B2433',
      '--color-brand-600': '#571B29', '--color-brand-700': '#5F1E2D', '--color-brand-800': '#47161F',
      '--color-brand-900': '#330F17',
    },
  },
  brick: {
    label: 'Terracotta',
    swatch: '#A34B18',
    vars: {
      '--color-brand-50': '#FBF1EA', '--color-brand-100': '#F6E1D0', '--color-brand-200': '#EAC0A0',
      '--color-brand-300': '#DD9E72', '--color-brand-400': '#CE7A45', '--color-brand-500': '#C05D22',
      '--color-brand-600': '#A34B18', '--color-brand-700': '#833B12', '--color-brand-800': '#632C0D',
      '--color-brand-900': '#4A2109',
    },
  },
  forest: {
    label: 'Forest',
    swatch: '#417B2E',
    vars: {
      '--color-brand-50': '#EEF4EC', '--color-brand-100': '#D6E7CF', '--color-brand-200': '#AECDA0',
      '--color-brand-300': '#82B06E', '--color-brand-400': '#5E9448', '--color-brand-500': '#417B2E',
      '--color-brand-600': '#326022', '--color-brand-700': '#274C1B', '--color-brand-800': '#1E3A15',
      '--color-brand-900': '#162B10',
    },
  },
  plum: {
    label: 'Plum',
    swatch: '#833C81',
    vars: {
      '--color-brand-50': '#F5EEF5', '--color-brand-100': '#E8D6E8', '--color-brand-200': '#D0AAD0',
      '--color-brand-300': '#B77CB6', '--color-brand-400': '#9E559C', '--color-brand-500': '#833C81',
      '--color-brand-600': '#6B2E69', '--color-brand-700': '#552453', '--color-brand-800': '#331532',
      '--color-brand-900': '#260F26',
    },
  },
  ocean: {
    label: 'Ocean',
    swatch: '#1F7C8C',
    vars: {
      '--color-brand-50': '#E9F3F5', '--color-brand-100': '#CBE6EA', '--color-brand-200': '#9CCED6',
      '--color-brand-300': '#66B2BE', '--color-brand-400': '#3C97A6', '--color-brand-500': '#1F7C8C',
      '--color-brand-600': '#166470', '--color-brand-700': '#114E58', '--color-brand-800': '#0D3C44',
      '--color-brand-900': '#0A2D33',
    },
  },
  sage: {
    label: 'Sage',
    swatch: '#67754A',
    vars: {
      '--color-brand-50': '#F0F2EC', '--color-brand-100': '#DEE3D3', '--color-brand-200': '#C0C9AD',
      '--color-brand-300': '#9FAC85', '--color-brand-400': '#829063', '--color-brand-500': '#67754A',
      '--color-brand-600': '#515D3A', '--color-brand-700': '#3F492E', '--color-brand-800': '#2F3722',
      '--color-brand-900': '#232819',
    },
  },
  rose: {
    label: 'Rose',
    swatch: '#BE4157',
    vars: {
      '--color-brand-50': '#FBEEF0', '--color-brand-100': '#F6D8DD', '--color-brand-200': '#ECB0BA',
      '--color-brand-300': '#E08696', '--color-brand-400': '#D15E73', '--color-brand-500': '#BE4157',
      '--color-brand-600': '#9E3145', '--color-brand-700': '#7E2637', '--color-brand-800': '#601D2A',
      '--color-brand-900': '#47151F',
    },
  },

};

export const DEFAULT_THEME = 'lamplight';

/** The paper everything is written on, whatever the theme. */
export const PAPER = '#F7EFDB';

// --- tiny color helpers so dark mode + spines can be derived from the ramp ---
function hexToRgb(h) {
  h = h.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function rgbToHex(rgb) {
  return '#' + rgb.map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0')).join('');
}
/** Linear blend of two hex colors. t=0 → a, t=1 → b. */
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex([0, 1, 2].map((i) => A[i] + (B[i] - A[i]) * t));
}

/**
 * Lamplight at night: the same room with the lamp lit. The paper goes dark and
 * warm, text turns cream, and the theme's own color is brightened a little so
 * buttons and links still stand out.
 */
export function darkVarsFor(theme) {
  const b = (n) => theme.vars[`--color-brand-${n}`];
  const PAGE = '#2A2019';
  const CREAM = '#F6E8C8';
  return {
    '--color-paper': PAGE,
    '--color-surface': '#3A2D22',
    '--color-ink': CREAM,
    '--color-heading': '#E6CF95',

    // Backgrounds (50 to 200) sink into the room; 300 to 600 stay the theme's
    // color; 700 to 900 are light enough to read as text.
    '--color-brand-50': mix(PAGE, b(500), 0.16),
    '--color-brand-100': mix(PAGE, b(500), 0.3),
    '--color-brand-200': mix(PAGE, b(400), 0.6),
    '--color-brand-300': mix(b(400), PAGE, 0.15),
    '--color-brand-400': mix(b(400), CREAM, 0.12),
    '--color-brand-500': mix(b(500), b(400), 0.6),
    '--color-brand-600': b(400),
    '--color-brand-700': mix(b(200), CREAM, 0.45),
    '--color-brand-800': mix(b(100), CREAM, 0.5),
    '--color-brand-900': CREAM,

    '--color-stone-50': '#33271D', '--color-stone-100': '#3D2F24', '--color-stone-200': '#4D3C2D',
    '--color-stone-300': '#6B573F', '--color-stone-400': '#B39C74', '--color-stone-500': '#C6B189',
    '--color-stone-600': '#D6C39C', '--color-stone-700': '#E6D6B2',

    '--color-amber-50': '#33271D', '--color-amber-100': '#443425',
    '--color-status-reading': '#E0A95A', '--color-status-read': '#A9C08A',
    '--color-status-want': '#A9C3BF', '--color-status-dnf': '#E39A8C',
  };
}

/** What stays the same by day and by lamplight: spines, the bar's cloth and the armchair. */
function fixedVarsFor(theme) {
  const b = (n) => theme.vars[`--color-brand-${n}`];
  const spines = theme.spines || [400, 500, 600, 700, 800, 300].map(b);
  return {
    ...Object.fromEntries(spines.map((c, i) => [`--spine-${i + 1}`, c])),
    '--cloth': theme.cloth || b(800),
    '--nook-chair': theme.chair?.[0] || b(700),
    '--nook-chair-soft': theme.chair?.[1] || b(500),
  };
}

// Tracks the custom properties set last time so we can clear them on change.
let appliedKeys = [];

export function applyTheme(id, dark = false) {
  const theme = THEMES[id] || THEMES[DEFAULT_THEME];
  const root = document.documentElement;
  appliedKeys.forEach((k) => root.style.removeProperty(k));
  const vars = {
    ...theme.vars,
    '--color-heading': theme.heading || theme.vars['--color-brand-800'],
    ...fixedVarsFor(theme),
    ...(dark ? darkVarsFor(theme) : {}),
  };
  Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v));
  appliedKeys = Object.keys(vars);
  root.classList.toggle('dark', Boolean(dark));
}
