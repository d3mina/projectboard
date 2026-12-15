// Theme catalog, project accent palette, and inline SVG icons.

export const DEFAULT_THEME = 'midnight';

export const THEMES = [
  // Neutral dark themes (real production design systems, zero color cast)
  { id: 'midnight',       group: 'dark',  name: 'Midnight',       sub: 'urza/yap · near-black + violet',  swatches: ['#0A0A14', '#1A1A26', '#B388FF'] },
  { id: 'linear-dark',    group: 'dark',  name: 'Linear Dark',    sub: 'Linear · luminance hairlines',    swatches: ['#08090A', '#151619', '#5E6AD2'] },
  { id: 'vercel-noir',    group: 'dark',  name: 'Vercel Noir',    sub: 'Geist · OLED black + sharp edge', swatches: ['#000000', '#111111', '#0072F5'] },
  { id: 'raycast-dark',   group: 'dark',  name: 'Raycast',        sub: 'Raycast · neutral dark + coral',  swatches: ['#07080A', '#18191C', '#FF6363'] },
  { id: 'github-dark',    group: 'dark',  name: 'GitHub Dark',    sub: 'Primer · charcoal + blue',        swatches: ['#0D1117', '#1C2128', '#2F81F7'] },
  // Clean light & paper themes (low-glare backdrop, elevated matte cards, neutral ink)
  { id: 'teahouse',           group: 'light', name: 'Tea House',          sub: 'urza/yap · 4pm celadon garden',     swatches: ['#A0C0C0', '#FCFBF8', '#B67120'] },
  { id: 'teahouse-afternoon', group: 'light', name: 'Tea House Sunset',   sub: 'urza/yap · 6pm golden + sand cards', swatches: ['#E0C060', '#EFE9DC', '#B45916'] },
  { id: 'solarized-light',    group: 'light', name: 'Solarized Light',    sub: 'Schoonover · base3 cream + blue',   swatches: ['#EEE8D5', '#FDF6E3', '#268BD2'] },
  { id: 'solarized-v2',       group: 'light', name: 'Solarized Light II', sub: 'Cool base1 frame + warm base3',     swatches: ['#C3D0CF', '#FDF6E3', '#268BD2'] },
  { id: 'notion-paper',    group: 'light', name: 'Notion Warm',     sub: 'Notion · warm stone + ivory',       swatches: ['#E8E7E3', '#FAF9F6', '#2383E2'] },
  { id: 'linear-light',    group: 'light', name: 'Linear Light',    sub: 'Linear · cool crisp hairlines',     swatches: ['#EDEEF3', '#FCFCFE', '#5E6AD2'] },
  { id: 'things-light',    group: 'light', name: 'Things / Apple',  sub: 'HIG · soft ambient elevation',      swatches: ['#E5E5EA', '#FAFBFD', '#007AFF'] },
  { id: 'editorial-desk',  group: 'light', name: 'Editorial Desk',  sub: 'Subtle desk grain + serif titles',  swatches: ['#E3E1DB', '#FAF9F5', '#2F5D8A'] }
];

export const PROJECT_ACCENTS = [
  { name: 'Green',  hex: '#99C794' },
  { name: 'Blue',   hex: '#6699CC' },
  { name: 'Orange', hex: '#F9AE58' },
  { name: 'Teal',   hex: '#5FB4B4' },
  { name: 'Pink',   hex: '#C695C6' },
  { name: 'Coral',  hex: '#F97B58' },
  { name: 'Red',    hex: '#EC5F67' },
  { name: 'Yellow', hex: '#FAC761' }
];

export const RESIZE_ICONS = {
  fit: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3v10M14 3v10M5 8h6M5 8l2-2M5 8l2 2M11 8L9 6M11 8l-2 2"/></svg>`,
  equal: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="3" width="3.3" height="10" rx="0.8"/><rect x="6.35" y="3" width="3.3" height="10" rx="0.8"/><rect x="10.7" y="3" width="3.3" height="10" rx="0.8"/></svg>`,
  compact: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="3" width="2.4" height="10" rx="0.6"/><rect x="5" y="3" width="2.4" height="10" rx="0.6"/><rect x="8.5" y="3" width="2.4" height="10" rx="0.6"/><rect x="12" y="3" width="2.4" height="10" rx="0.6"/></svg>`,
  wide: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="5.2" height="10" rx="1"/><rect x="8.8" y="3" width="5.2" height="10" rx="1"/></svg>`
};

export const ICONS = {
  search: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5L14 14"/></svg>`,
  foldClosed: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="3" width="12" height="3.5" rx="1"/><rect x="2" y="9.5" width="12" height="3.5" rx="1"/></svg>`,
  foldTodos: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.2" width="12" height="3" rx="0.8"/><path d="M2.5 8.5l1.3 1.3 2.4-2.4M8.2 8.7h5.3M2.5 12.5l1.3 1.3 2.4-2.4M8.2 12.7h5.3"/></svg>`,
  solo: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9"/></svg>`,
  shelf: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M6 2.5v11M10 2.5v11"/></svg>`,
  archive: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><rect x="1.8" y="2.5" width="12.4" height="3.2" rx="0.8"/><path d="M2.8 5.7v6.8a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1V5.7"/><path d="M6.4 8.8h3.2"/></svg>`,
  pr: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="4" cy="3.8" r="1.8"/><circle cx="4" cy="12.2" r="1.8"/><circle cx="12" cy="12.2" r="1.8"/><path d="M4 5.6v4.8M12 10.4V7a3 3 0 0 0-3-3H7"/></svg>`,
  issue: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none"/></svg>`,
  spark: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1.8l1.6 4.2 4.2 1.6-4.2 1.6L8 13.4 6.4 9.2 2.2 7.6l4.2-1.6z"/></svg>`,
  pin: `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5.5 2.5h5l-.8 4.2 2.3 2.1v1.2H4V8.8l2.3-2.1z"/><path d="M8 10v4"/></svg>`,
  photo: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.6"/><circle cx="5.5" cy="6.3" r="1.2"/><path d="M2.4 11.6l3.6-3.2 2.6 2.3 2.2-1.9 3 2.8"/></svg>`,
  palette: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M8 2a6 6 0 1 0 0 12h1.2a1.6 1.6 0 0 0 1.2-2.6 1.4 1.4 0 0 1 1-2.4H12a2 2 0 0 0 2-2A5 5 0 0 0 8 2z"/><circle cx="5.4" cy="6.6" r="0.8" fill="currentColor" stroke="none"/><circle cx="8" cy="5.2" r="0.8" fill="currentColor" stroke="none"/><circle cx="10.6" cy="6.6" r="0.8" fill="currentColor" stroke="none"/></svg>`,
  settings: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><line x1="2.2" y1="4.2" x2="13.8" y2="4.2"/><circle cx="5.6" cy="4.2" r="1.5" fill="var(--bg-control)"/><line x1="2.2" y1="8" x2="13.8" y2="8"/><circle cx="10.6" cy="8" r="1.5" fill="var(--bg-control)"/><line x1="2.2" y1="11.8" x2="13.8" y2="11.8"/><circle cx="6.8" cy="11.8" r="1.5" fill="var(--bg-control)"/></svg>`,
  folder: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M1.8 4.2a1.2 1.2 0 0 1 1.2-1.2h3.1l1.4 1.6h5.5a1.2 1.2 0 0 1 1.2 1.2v6a1.2 1.2 0 0 1-1.2 1.2H3a1.2 1.2 0 0 1-1.2-1.2z"/></svg>`,
  refresh: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M13.5 8a5.5 5.5 0 1 1-1.4-3.7"/><path d="M13.5 2.8v2.6h-2.6"/></svg>`
};
