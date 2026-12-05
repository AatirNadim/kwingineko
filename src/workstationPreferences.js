import { DEFAULT_CAT_APPEARANCE, normalizeCatAppearance } from './catAppearance.js';
import { DEFAULT_THEME_ID, normalizeAccent, WORKSTATION_THEMES } from './workstationThemes.js';

const STORAGE_KEY = 'workstation-settings';

export const DEFAULT_WORKSTATION_SETTINGS = {
  theme: DEFAULT_THEME_ID,
  accent: null,
  crt: false,
  starfield: 'normal',
  motion: 'system',
  followCursor: false,
  cookieSound: true,
  catSound: true,
  catAppearance: DEFAULT_CAT_APPEARANCE,
};

export function readWorkstationSettings() {
  const defaults = DEFAULT_WORKSTATION_SETTINGS;
  try {
    const legacyCookieSound = window.localStorage.getItem('fortune_cookie_sfx') !== 'false';
    let saved;
    try {
      saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      // An unreadable preference should not prevent the workstation from loading.
    }

    return {
      theme: WORKSTATION_THEMES.some(({ id }) => id === saved?.theme) ? saved.theme : defaults.theme,
      accent: normalizeAccent(saved?.accent),
      crt: typeof saved?.crt === 'boolean' ? saved.crt : defaults.crt,
      starfield: ['off', 'low', 'normal', 'high'].includes(saved?.starfield) ? saved.starfield : defaults.starfield,
      motion: saved?.motion === 'reduced' ? 'reduced' : defaults.motion,
      followCursor: typeof saved?.followCursor === 'boolean' ? saved.followCursor : defaults.followCursor,
      cookieSound: typeof saved?.cookieSound === 'boolean' ? saved.cookieSound : legacyCookieSound,
      catSound: typeof saved?.catSound === 'boolean' ? saved.catSound : defaults.catSound,
      catAppearance: normalizeCatAppearance(saved?.catAppearance),
    };
  } catch {
    return defaults;
  }
}

export function saveWorkstationSettings(settings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    return true;
  } catch {
    // The current visit can still use preferences if storage is unavailable.
    return false;
  }
}

export function fortuneAccent(luckyHex) {
  if (!/^0x[0-9a-f]{4}$/i.test(luckyHex)) return null;
  const color = Number(luckyHex);
  // Expand the fortune slip's 16-bit code as an RGB565 color.
  const channels = [
    Math.round(((color >> 11) & 31) * 255 / 31),
    Math.round(((color >> 5) & 63) * 255 / 63),
    Math.round((color & 31) * 255 / 31),
  ];
  return '#' + channels.map((channel) => channel.toString(16).padStart(2, '0')).join('').toUpperCase();
}
