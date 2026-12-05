export const DEFAULT_CAT_APPEARANCE = {
  coat: 'charcoal',
  pattern: 'tuxedo',
  size: 'medium',
};

export const CAT_COATS = [
  { id: 'charcoal', label: 'Charcoal', fur: '#2b2d24', mid: '#383b30', highlight: '#4d5142', outline: '#3e4034', marking: '#747867', face: '#f8f8f2' },
  { id: 'orange', label: 'Orange', fur: '#c77836', mid: '#dd914d', highlight: '#efaa65', outline: '#784323', marking: '#8e4727', face: '#301c16' },
  { id: 'gray', label: 'Gray', fur: '#838b9a', mid: '#a0a8b5', highlight: '#b7bfca', outline: '#4a5260', marking: '#505e72', face: '#242934' },
  { id: 'white', label: 'White', fur: '#d4cabe', mid: '#e4dcd0', highlight: '#f0e8da', outline: '#877868', marking: '#a49688', face: '#3b3027' },
];

export const CAT_PATTERNS = [
  { id: 'tuxedo', label: 'Tuxedo' },
  { id: 'solid', label: 'Solid' },
  { id: 'tabby', label: 'Tabby' },
  { id: 'patches', label: 'Patches' },
];

export const CAT_SIZES = [
  { id: 'small', label: 'Small', desk: 66, cursor: 36 },
  { id: 'medium', label: 'Medium', desk: 84, cursor: 48 },
  { id: 'large', label: 'Large', desk: 96, cursor: 60 },
];

export function getCatCoat(id) {
  return CAT_COATS.find((coat) => coat.id === id) ?? CAT_COATS[0];
}

export function getCatSize(id) {
  return CAT_SIZES.find((size) => size.id === id) ?? CAT_SIZES[1];
}

export function normalizeCatAppearance(appearance) {
  return {
    coat: getCatCoat(appearance?.coat).id,
    pattern: CAT_PATTERNS.find(({ id }) => id === appearance?.pattern)?.id ?? DEFAULT_CAT_APPEARANCE.pattern,
    size: getCatSize(appearance?.size).id,
  };
}
