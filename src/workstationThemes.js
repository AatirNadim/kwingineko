const monokai = {
  canvas: '#171814',
  surface: '#1E1F1C',
  'surface-card': '#20211E',
  'surface-inset': '#141512',
  'surface-well': '#242520',
  focus: '#414339',
  line: '#45463E',
  'line-subtle': '#36372F',
  ink: '#F8F8F2',
  'ink-secondary': '#D6D4C5',
  muted: '#B4B19E',
  'muted-dim': '#88846F',
  pink: '#F92672',
  lime: '#A6E22E',
  yellow: '#E6DB74',
  violet: '#AE81FF',
};

export const DEFAULT_THEME_ID = 'monokai';
export const DEFAULT_THEME_COLORS = monokai;

export const WORKSTATION_THEMES = [
  { id: DEFAULT_THEME_ID, label: 'Monokai', colors: monokai },
  {
    id: 'amber',
    label: 'Amber Terminal',
    colors: {
      canvas: '#19130D',
      surface: '#211911',
      'surface-card': '#251C12',
      'surface-inset': '#151008',
      'surface-well': '#2D2215',
      focus: '#41301E',
      line: '#54402B',
      'line-subtle': '#3E2D1C',
      ink: '#FFF1D9',
      'ink-secondary': '#E9D3B1',
      muted: '#C6AC89',
      'muted-dim': '#AA906F',
      pink: '#FF9278',
      lime: '#FFBD68',
      yellow: '#FFE097',
      violet: '#D7ACEF',
    },
  },
  {
    id: 'phosphor',
    label: 'Green Phosphor',
    colors: {
      canvas: '#0F1B14',
      surface: '#142219',
      'surface-card': '#17261B',
      'surface-inset': '#0C160F',
      'surface-well': '#1A2D20',
      focus: '#2A3D30',
      line: '#3B5242',
      'line-subtle': '#2A3C2F',
      ink: '#EAF7E9',
      'ink-secondary': '#C6DFC8',
      muted: '#A5C0A8',
      'muted-dim': '#8CA890',
      pink: '#8BE8C5',
      lime: '#B0F38C',
      yellow: '#E0E88B',
      violet: '#AFCCF3',
    },
  },
  {
    id: 'midnight',
    label: 'Midnight Blue',
    colors: {
      canvas: '#111727',
      surface: '#171F32',
      'surface-card': '#1A2337',
      'surface-inset': '#0E1422',
      'surface-well': '#202942',
      focus: '#2D3A54',
      line: '#405170',
      'line-subtle': '#2F3B55',
      ink: '#F0F5FF',
      'ink-secondary': '#D0DBF0',
      muted: '#ACBCD7',
      'muted-dim': '#92A3BE',
      pink: '#FF9AC6',
      lime: '#85CFFF',
      yellow: '#F2DD92',
      violet: '#C7AEFF',
    },
  },
].map((theme) => ({
  ...theme,
  swatches: [theme.colors.lime, theme.colors.pink, theme.colors.yellow, theme.colors.violet],
}));

function getTheme(themeId) {
  return WORKSTATION_THEMES.find(({ id }) => id === themeId) ?? WORKSTATION_THEMES[0];
}

export function normalizeAccent(value) {
  if (typeof value !== 'string') return null;
  const hex = value.trim().replace(/^#/, '');
  return /^[0-9a-f]{6}$/i.test(hex) ? `#${hex.toUpperCase()}` : null;
}

export function colorChannels(hex) {
  return hex.slice(1).match(/../g).map((channel) => Number.parseInt(channel, 16));
}

function relativeLuminance(channels) {
  const [red, green, blue] = channels.map((channel) => {
    const srgb = channel / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function resolveThemeAccent(themeId, customAccent) {
  const { colors } = getTheme(themeId);
  const hex = normalizeAccent(customAccent);
  if (!hex) return colors.lime;

  // Focus is the lightest panel background, so check it before using the accent as text.
  const minimumLuminance = 4.5 * (relativeLuminance(colorChannels(colors.focus)) + 0.05) - 0.05;
  const channels = colorChannels(hex);
  if (relativeLuminance(channels) >= minimumLuminance) return hex;

  // Find the smallest mix with white that meets contrast on the selected palette.
  const lighten = (amount) => channels.map((channel) => Math.round(channel + (255 - channel) * amount / 255));
  let lower = 0;
  let upper = 255;
  while (lower < upper) {
    const amount = Math.floor((lower + upper) / 2);
    if (relativeLuminance(lighten(amount)) < minimumLuminance) lower = amount + 1;
    else upper = amount;
  }
  return `#${lighten(upper).map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function applyWorkstationTheme(themeId, customAccent) {
  const { colors } = getTheme(themeId);
  const { documentElement } = document;
  const accent = resolveThemeAccent(themeId, customAccent);
  for (const [token, hex] of Object.entries({ ...colors, lime: accent })) {
    documentElement.style.setProperty(`--${token}`, colorChannels(hex).join(' '));
  }
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', colors.canvas);
}
