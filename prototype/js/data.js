// Seed data, project accent palette, and compact inline SVG icons for the reference prototype.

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
  folder: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><path d="M1.8 4.2a1.2 1.2 0 0 1 1.2-1.2h3.1l1.4 1.6h5.5a1.2 1.2 0 0 1 1.2 1.2v6a1.2 1.2 0 0 1-1.2 1.2H3a1.2 1.2 0 0 1-1.2-1.2z"/></svg>`
};

export const COVER_PRESETS = [
  { label: 'vrtti',     src: 'assets/vrtti-cover.jpg' },
  { label: 'Yap',       src: 'assets/yap-cover.jpg' },
  { label: 'Attic',     src: 'assets/attic-cover.jpg' },
  { label: 'PhoneKeeb', src: 'assets/phonekeeb-cover.jpg' },
  { label: 'RelayBox',  src: 'assets/relaybox-cover.jpg' },
  { label: 'SkyMusic',  src: 'assets/skymusic-cover.jpg' },
  { label: 'Sauna',     src: 'assets/sauna-cover.jpg' }
];

const UNFEED_COVER = `data:image/svg+xml;utf8,` + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#232b38"/>
      <stop offset="100%" stop-color="#2e3846"/>
    </linearGradient>
  </defs>
  <rect width="800" height="360" fill="url(#g)"/>
  <circle cx="660" cy="70" r="160" fill="#6699CC" opacity="0.18"/>
  <rect x="120" y="70" width="560" height="64" rx="10" fill="#303841" stroke="#6699CC" stroke-opacity="0.45"/>
  <circle cx="158" cy="102" r="13" fill="#6699CC" opacity="0.8"/>
  <rect x="188" y="92" width="250" height="9" rx="4" fill="#D8DEE9" opacity="0.75"/>
  <rect x="188" y="110" width="160" height="7" rx="3" fill="#A6ACB9" opacity="0.5"/>
  <rect x="150" y="154" width="500" height="64" rx="10" fill="#303841" stroke="#6699CC" stroke-opacity="0.28"/>
  <circle cx="188" cy="186" r="13" fill="#5FB4B4" opacity="0.65"/>
  <rect x="218" y="176" width="220" height="9" rx="4" fill="#D8DEE9" opacity="0.55"/>
  <rect x="218" y="194" width="140" height="7" rx="3" fill="#A6ACB9" opacity="0.4"/>
</svg>`);

const ORTHO_COVER = `data:image/svg+xml;utf8,` + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360">
  <rect width="800" height="360" fill="#232c27"/>
  <path d="M60 80 H250 L300 130 H510 L560 80 H740 M60 280 H230 L280 230 H520 L570 280 H740" stroke="#99C794" stroke-opacity="0.25" stroke-width="2" fill="none"/>
  <g transform="translate(195, 72)">
    ${Array.from({ length: 18 }, (_, i) => {
      const c = i % 6, r = Math.floor(i / 6);
      const x = c * 68 + (c >= 3 ? 24 : 0), y = r * 72;
      return `<rect x="${x}" y="${y}" width="54" height="54" rx="8" fill="#2E3832" stroke="#99C794" stroke-opacity="0.6" stroke-width="2"/>
              <rect x="${x + 16}" y="${y + 16}" width="22" height="22" rx="3" fill="#99C794" fill-opacity="0.22"/>`;
    }).join('')}
  </g>
</svg>`);

const NAS_COVER = `data:image/svg+xml;utf8,` + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360">
  <rect width="800" height="360" fill="#1e262c"/>
  <g transform="translate(180,58)">
    <rect width="440" height="244" rx="14" fill="#29323b" stroke="#99C794" stroke-opacity="0.55" stroke-width="2"/>
    <rect x="28" y="32" width="88" height="180" rx="6" fill="#1e242b" stroke="#455260"/>
    <rect x="132" y="32" width="88" height="180" rx="6" fill="#1e242b" stroke="#455260"/>
    <rect x="236" y="32" width="88" height="180" rx="6" fill="#1e242b" stroke="#455260"/>
    <rect x="340" y="32" width="72" height="180" rx="6" fill="#1e242b" stroke="#455260"/>
    <circle cx="72" cy="62" r="5" fill="#99C794"/><circle cx="176" cy="62" r="5" fill="#99C794"/>
    <circle cx="280" cy="62" r="5" fill="#99C794"/><circle cx="376" cy="62" r="5" fill="#5FB4B4"/>
  </g>
</svg>`);

const TABTRIAGE_COVER = `data:image/svg+xml;utf8,` + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 360">
  <rect width="800" height="360" fill="#282229"/>
  <rect x="150" y="72" width="500" height="216" rx="12" fill="#322c35" stroke="#EC5F67" stroke-opacity="0.45" stroke-width="2"/>
  <rect x="176" y="102" width="130" height="26" rx="5" fill="#221e24"/>
  <rect x="316" y="102" width="130" height="26" rx="5" fill="#221e24"/>
  <line x1="210" y1="90" x2="590" y2="265" stroke="#EC5F67" stroke-opacity="0.35" stroke-width="3" stroke-dasharray="8 6"/>
</svg>`);

export function buildDefaultState() {
  return {
    minimapHeight: 42,
    activeWorkspaceId: 'ws-main',
    workspaces: [
      {
        id: 'ws-main',
        short: 'ALL',
        name: 'All Projects',
        accent: '#F9AE58',
        projectIds: ['vrtti', 'yap', 'attic', 'phonekeeb', 'relaybox', 'skymusic', 'sauna', 'unfeed', 'orthopad'],
        shelvedIds: ['skymusic', 'sauna', 'unfeed', 'orthopad'],
        widths: { vrtti: 350, yap: 350, attic: 380, phonekeeb: 330, relaybox: 330, skymusic: 330, sauna: 330, unfeed: 320, orthopad: 320 }
      },
      {
        id: 'ws-dev',
        short: 'DEV',
        name: 'Software',
        accent: '#99C794',
        projectIds: ['vrtti', 'yap', 'phonekeeb', 'unfeed', 'skymusic'],
        shelvedIds: ['unfeed'],
        widths: { vrtti: 430, yap: 410, phonekeeb: 370, skymusic: 340, unfeed: 330 }
      },
      {
        id: 'ws-home',
        short: 'HOME',
        name: 'House & Hardware',
        accent: '#6699CC',
        projectIds: ['attic', 'sauna', 'orthopad'],
        shelvedIds: [],
        widths: { attic: 470, sauna: 380, orthopad: 350 }
      }
    ],
    projects: {
      vrtti: {
        id: 'vrtti',
        name: 'vrtti · editor',
        accent: '#99C794',
        cover: 'assets/vrtti-cover.jpg',
        updated: '4h ago',
        shelfNote: 'Ready for v0.8 desktop titlebar polish',
        git: {
          repo: 'd3mina/editor',
          branch: 'feat/tauri-titlebar',
          commits: [
            { sha: 'e84c21a', msg: 'fix(sync): guard WAL checkpoint during multi-device push', age: '4h' },
            { sha: '91b0f4d', msg: 'feat(tauri): custom frameless drag region for Linux Wayland', age: '1d' },
            { sha: '7c3e109', msg: 'perf(boot): defer space-invite key parse until drawer opens', age: '2d' },
            { sha: '402a8f1', msg: 'docs(ste100): tighten sync conflict dialog copy', age: '4d' },
            { sha: '19d3c88', msg: 'fix(cm6): preserve selection anchor across external file reload', age: '5d' },
            { sha: '6b71e20', msg: 'chore(ci): cache Rust target dir on Linux AppImage runner', age: '7d' }
          ]
        },
        github: {
          repo: 'd3mina/editor',
          prs: [
            { num: 48, title: 'feat(tauri): Wayland & Win11 custom titlebar drag region', state: 'open', ci: 'pass', plus: 184, minus: 29, age: '2h' },
            { num: 49, title: 'docs(spaces): 60-second Sync Spaces invite guide', state: 'draft', ci: 'run', plus: 92, minus: 14, age: '1h' },
            { num: 46, title: 'fix(sync): serialize WAL checkpoint during multi-device push', state: 'merged', age: '4h' },
            { num: 43, title: 'perf(boot): lazy-load age invite key parser', state: 'merged', age: '2d' },
            { num: 41, title: 'fix(cm6): keep Mariana caret sharp without transform blur', state: 'merged', age: '5d' }
          ],
          issues: [
            { num: 19, title: 'Audit age/Ed25519 key rotation & offline recovery UX', pinned: true, label: 'security', age: '11d' },
            { num: 31, title: 'v0.8 Desktop release checklist (Linux, Win11, macOS)', pinned: true, label: 'release', age: '6d' },
            { num: 47, title: 'Caret pixel offset on 125% fractional Wayland scale', pinned: false, label: 'wayland', age: '1d' },
            { num: 45, title: 'Plain-text paste shortcut inside raw fenced code block', pinned: false, label: 'editor', age: '3d' },
            { num: 44, title: 'Remember per-note scroll offset across cold restart', pinned: false, label: 'ux', age: '4d' },
            { num: 40, title: 'Export single decrypted space folder as plain .zip', pinned: false, label: 'sync', age: '8d' },
            { num: 38, title: 'Optional vim j/k navigation in quick-switcher list', pinned: false, label: 'keys', age: '10d' }
          ]
        },
        aiSessions: [
          {
            id: 'ai-vr-1',
            agent: 'Claude 4.6',
            source: 'agy',
            status: 'running',
            title: 'Wayland custom titlebar drag & CSD resize edges',
            summary: 'Wired gtk4 edge hit-test margins; testing pointer coords at 125% scale.',
            turns: 14,
            age: '12m ago'
          },
          {
            id: 'ai-vr-2',
            agent: 'Gemini 4',
            source: 'agy',
            status: 'done',
            title: 'Serialize SQLite WAL checkpoint under concurrent push',
            summary: 'Added busy_timeout + write-gate lock; 0 SQLITE_BUSY errors across 50 parallel syncs.',
            turns: 22,
            age: '4h ago'
          },
          {
            id: 'ai-vr-3',
            agent: 'Claude 4.6',
            source: 'cli',
            status: 'done',
            title: 'STE-100 copy pass on Sync Spaces conflict dialog',
            summary: 'Replaced 3 passive warnings with direct 1-sentence action labels.',
            turns: 7,
            age: '2d ago'
          }
        ],
        cards: [
          {
            id: 'vr-status',
            format: 'md',
            raw: `### Where I left off\nAge/Ed25519 sync space conflict merge cleanly resolves offline edits. Ready to polish Tauri Linux/Windows titlebar drag region and tag \`v0.8\`.`
          },
          {
            id: 'vr-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Polish Tauri custom titlebar drag region on Wayland & Win11\n- [ ] Write simplified user guide for Sync Spaces invite flow\n- [ ] Verify zero-RTT cold boot with 2,000 encrypted notes\n- [x] Guard SQLite WAL checkpoint under concurrent push`
          },
          { id: 'vrtti-card-commits', kind: 'commits', raw: '' },
          { id: 'vrtti-card-prs', kind: 'prs', raw: '' },
          { id: 'vrtti-card-issues', kind: 'issues', raw: '' },
          { id: 'vrtti-card-ai', kind: 'ai', raw: '' }
        ]
      },

      yap: {
        id: 'yap',
        name: 'Yap',
        accent: '#C695C6',
        cover: 'assets/yap-cover.jpg',
        updated: 'Yesterday',
        shelfNote: 'Testing 2MB vs 4MB chunk resume on 3G',
        git: {
          repo: 'd3mina/yap',
          branch: 'feat/resumable-uploads',
          commits: [
            { sha: 'c39d820', msg: 'feat(upload): Tus-style chunked Range PATCH endpoint', age: '1d' },
            { sha: '5f11a08', msg: 'fix(ios): keep GIF bottom-sheet above visualViewport keyboard', age: '3d' },
            { sha: '19ab44e', msg: 'perf(cache): hydrate last 80 channel messages from IndexedDB', age: '5d' },
            { sha: '08e7c12', msg: 'chore(docker): multi-arch buildx workflow for arm64', age: '6d' },
            { sha: 'b42e119', msg: 'feat(voice): Opus DTX silence suppression toggle', age: '8d' },
            { sha: '71ca093', msg: 'fix(outbox): dedupe optimistic message retry on reconnect', age: '9d' }
          ]
        },
        github: {
          repo: 'd3mina/yap',
          prs: [
            { num: 112, title: 'feat(upload): Tus resumable Range PATCH + 2MB chunks', state: 'open', ci: 'pass', plus: 248, minus: 41, age: '5h' },
            { num: 109, title: 'fix(ios): pin GIF bottom sheet above visualViewport', state: 'merged', age: '3d' },
            { num: 106, title: 'perf(cache): zero-RTT IndexedDB channel history hydration', state: 'merged', age: '5d' },
            { num: 104, title: 'chore(docker): publish arm64 + amd64 OCI manifest', state: 'merged', age: '6d' }
          ],
          issues: [
            { num: 88, title: 'Slow-3G latency budget (<50ms optimistic local echo)', pinned: true, label: 'perf', age: '18d' },
            { num: 115, title: 'Show per-chunk upload progress bar on cellular retry', pinned: false, label: 'upload', age: '12h' },
            { num: 114, title: 'Opus DTX bitrate step-down above 10% cellular loss', pinned: false, label: 'voice', age: '1d' },
            { num: 111, title: 'Raspberry Pi 5 arm64 container idle RAM ceiling', pinned: false, label: 'docker', age: '4d' },
            { num: 108, title: 'Long-press reaction sheet haptic guard on iOS PWA', pinned: false, label: 'mobile', age: '6d' }
          ]
        },
        aiSessions: [
          {
            id: 'ai-yp-1',
            agent: 'Gemini 4',
            source: 'agy',
            status: 'input',
            title: '2MB vs 4MB Tus chunk retry benchmark on 3G profile',
            summary: '2MB cuts retry waste by 38% at 4% packet loss. Ready to lock 2MB as default?',
            turns: 19,
            age: '35m ago'
          },
          {
            id: 'ai-yp-2',
            agent: 'Claude 4.6',
            source: 'agy',
            status: 'done',
            title: 'iOS Safari visualViewport keyboard inset for GIF sheet',
            summary: 'Synced sheet bottom offset with visualViewport resize listener.',
            turns: 11,
            age: '3d ago'
          },
          {
            id: 'ai-yp-3',
            agent: 'Codex',
            source: 'api',
            status: 'done',
            title: 'IndexedDB zero-RTT hydration before SignalR handshake',
            summary: 'Hydrates last 80 channel messages in 14ms on cold reload.',
            turns: 16,
            age: '5d ago'
          }
        ],
        cards: [
          {
            id: 'yap-status',
            format: 'md',
            raw: `### Where I left off\nOffline outbox & IndexedDB zero-RTT cache landed on \`main\`. Deciding between **2 MB** and **4 MB** chunk sizes for resumable video uploads over spotty 3G.`
          },
          {
            id: 'yap-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Test 2MB chunk resume over throttled 3G profile\n- [ ] Fix iOS Safari virtual keyboard overlap on GIF bottom sheet\n- [ ] Cut multi-arch Docker image (amd64 + arm64)\n- [x] Zero-RTT IndexedDB channel history hydration`
          },
          { id: 'yap-card-commits', kind: 'commits', raw: '' },
          { id: 'yap-card-prs', kind: 'prs', raw: '' },
          { id: 'yap-card-issues', kind: 'issues', raw: '' },
          { id: 'yap-card-ai', kind: 'ai', raw: '' }
        ]
      },

      attic: {
        id: 'attic',
        name: 'Attic Studio & Skylight',
        accent: '#F9AE58',
        cover: 'assets/attic-cover.jpg',
        updated: '5d ago',
        shelfNote: 'Waiting on Marek subpanel quote',
        git: null,
        gallery: {
          title: 'Site Photos & Material Checks',
          photos: [
            { src: 'assets/attic-cover.jpg', label: 'Framing', caption: 'Reinforced south rafters & collar ties around skylight opening' },
            { src: 'assets/attic-skylight-detail.jpg', label: 'Flashing', caption: 'Velux 1160 × 1420 mm curb framing & apron flashing detail' },
            { src: 'assets/attic-insulation.jpg', label: '160mm Wool', caption: '160 mm acoustic mineral wool fitted between rafters + cross-battens' },
            { src: 'assets/attic-oak-samples.jpg', label: 'Oak Oil', caption: 'Daylight test: Natural Matte Oil (left) vs Smoked Oak (right)' },
            { src: 'assets/attic-subpanel.jpg', label: 'Subpanel', caption: 'Knee-wall 3-circuit subpanel rough-in + parallel CAT6A conduit' }
          ]
        },
        aiSessions: [
          {
            id: 'ai-at-1',
            agent: 'Gemini 4',
            source: 'chat',
            status: 'done',
            title: 'Dew-point check for 160mm + 40mm mineral wool assembly',
            summary: 'Sd >= 100m vapour membrane on warm side keeps rafters condensation-free to -15°C.',
            turns: 9,
            age: '2d ago'
          },
          {
            id: 'ai-at-2',
            agent: 'Claude 4.6',
            source: 'chat',
            status: 'done',
            title: '3-circuit subpanel sizing + CAT6A conduit separation',
            summary: '3×16A B-curve + Type-A RCD; keep CAT6A 50mm clear of 230V feed.',
            turns: 6,
            age: '5d ago'
          }
        ],
        cards: [
          {
            id: 'at-status',
            format: 'md',
            raw: `### Where I left off\nCollar ties reinforced and skylight curb framed; roofer confirmed flashing delivery Tuesday.\n\n> Blocked on **Marek (electrician)** quote for 3-circuit subpanel.`
          },
          {
            id: 'at-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Call Marek Monday morning if quote isn't in inbox\n- [ ] Order 18 sheets 15mm acoustic drywall + vapour membrane\n- [ ] Compare Natural Oak vs Smoked Oak floor oil samples in daylight\n- [x] Reinforce south rafters & collar ties around opening`
          },
          {
            id: 'at-budget',
            format: 'html',
            raw: `<div style="font-size:12px;">
  <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
    <span>Budget: <strong>€3,420</strong> / €5,500</span>
    <span style="color:var(--text-muted);">62% · 1160×1420 mm</span>
  </div>
  <div style="height:5px;background:var(--bg-recessed);border-radius:99px;overflow:hidden;">
    <div style="width:62%;height:100%;background:var(--focus);"></div>
  </div>
</div>`
          },
          { id: 'attic-card-gallery', kind: 'gallery', raw: '' },
          { id: 'attic-card-ai', kind: 'ai', raw: '' }
        ]
      },

      phonekeeb: {
        id: 'phonekeeb',
        name: 'PhoneKeeb',
        accent: '#5FB4B4',
        cover: 'assets/phonekeeb-cover.jpg',
        updated: '3d ago',
        shelfNote: 'Tuning thumb release center dead-zone',
        git: {
          repo: 'd3mina/phonekeeb',
          branch: 'main',
          commits: [
            { sha: 'b72e901', msg: 'perf(lm): quantize CS trigram weights to Uint16 table', age: '3d' },
            { sha: '64d10ca', msg: 'feat(game): add 50-phrase WPM progression benchmark', age: '4d' },
            { sha: '2a9f773', msg: 'fix(wheel): smooth SVG sector highlight on diagonal swipe', age: '7d' },
            { sha: '90c4e18', msg: 'feat(dict): merge top 45k Czech inflection forms', age: '9d' },
            { sha: '4f18a02', msg: 'perf(touch): coalesce pointermove trail samples at 120Hz', age: '11d' },
            { sha: '12b7d44', msg: 'docs(bench): record baseline thumb WPM curve', age: '14d' }
          ]
        },
        github: {
          repo: 'd3mina/phonekeeb',
          prs: [
            { num: 27, title: 'feat(wheel): velocity-scaled center cancel hysteresis', state: 'open', ci: 'pass', plus: 74, minus: 19, age: '1d' },
            { num: 25, title: 'perf(lm): quantize Czech trigram weights to Uint16', state: 'merged', age: '3d' },
            { num: 23, title: 'feat(bench): 50-phrase bilingual WPM tracker', state: 'merged', age: '5d' },
            { num: 21, title: 'fix(svg): crisp sector ring geometry on 390px screens', state: 'merged', age: '8d' }
          ],
          // 1 pinned + 2 open (<= 3 open), so the conditional "+N more open" disclosure stays hidden
          issues: [
            { num: 12, title: 'Hit 45 WPM sustained on 50-phrase bilingual benchmark', pinned: true, label: 'goal', age: '21d' },
            { num: 28, title: 'Subtle haptic tick only on outer sector boundary cross', pinned: false, label: 'mobile', age: '2d' },
            { num: 26, title: 'Compare 6-sector vs 8-sector outer ring ergonomics', pinned: false, label: 'ux', age: '5d' }
          ]
        },
        aiSessions: [
          {
            id: 'ai-pk-1',
            agent: 'Gemini 4',
            source: 'agy',
            status: 'done',
            title: 'Velocity-adaptive dead-zone curve r(v) fitting',
            summary: 'Exponential decay prevents accidental center-cancel on fast thumb flicks.',
            turns: 15,
            age: '1d ago'
          },
          {
            id: 'ai-pk-2',
            agent: 'Claude 4.6',
            source: 'cli',
            status: 'done',
            title: 'Uint16 quantization of 180k Czech trigram weights',
            summary: 'Shrank gzipped bundle 4.1 MB -> 2.18 MB with <0.08% top-3 drift.',
            turns: 24,
            age: '3d ago'
          }
        ],
        cards: [
          {
            id: 'pk-status',
            format: 'md',
            raw: `### Where I left off\nBilingual Czech + English trigram scorer hits **91.4%** top-3 accuracy in \`bench.html\`. Still tuning center dead-zone radius when thumb lifts fast.`
          },
          {
            id: 'pk-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Tune dynamic dead-zone hysteresis from swipe velocity\n- [ ] Prune Czech trigram bundle below 2.5 MB gzipped\n- [ ] Record 50-phrase WPM curve on physical phone\n- [x] Build SVG radial sector trail visualizer`
          },
          { id: 'phonekeeb-card-commits', kind: 'commits', raw: '' },
          { id: 'phonekeeb-card-prs', kind: 'prs', raw: '' },
          { id: 'phonekeeb-card-issues', kind: 'issues', raw: '' },
          { id: 'phonekeeb-card-ai', kind: 'ai', raw: '' }
        ]
      },

      relaybox: {
        id: 'relaybox',
        name: 'RelayBox',
        accent: '#F97B58',
        cover: 'assets/relaybox-cover.jpg',
        updated: '14d ago',
        shelfNote: '4/6 advisor interviews done; smoke test next',
        git: null,
        aiSessions: [
          {
            id: 'ai-rb-1',
            agent: 'Claude 4.6',
            source: 'chat',
            status: 'done',
            title: 'Synthesize 4 tax advisor interview transcripts & pricing',
            summary: 'Strongest pull: zero-login branded drop link + instant PDF upload receipt.',
            turns: 12,
            age: '6d ago'
          }
        ],
        cards: [
          {
            id: 'rb-status',
            format: 'md',
            raw: `### Where I left off\nInterviewed 4 tax/legal advisors; all hate client portal logins and loved *"one branded link, browser-encrypted zip"*. Pricing model still open.`
          },
          {
            id: 'rb-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Put up 1-page smoke test (€12/mo vs €59/yr)\n- [ ] DM 2 boutique law offices for 15-min workflow check\n- [x] Complete 4 accountant discovery calls`
          },
          { id: 'relaybox-card-ai', kind: 'ai', raw: '' }
        ]
      },

      skymusic: {
        id: 'skymusic',
        name: 'SkyMusic Studio',
        accent: '#6699CC',
        cover: 'assets/skymusic-cover.jpg',
        updated: '19d ago',
        shelfNote: 'Lanterns validated; awaiting winter sheet',
        git: {
          repo: 'urza/skymusic',
          branch: 'main',
          commits: [
            { sha: '8d12f44', msg: 'song(lanterns): ration A5/C6 climax & pass skyvalidate --strict', age: '19d' },
            { sha: '3109b2c', msg: 'tools(skyrender): add --high-on-top 64-beat slice flag', age: '22d' },
            { sha: '7a50c19', msg: 'song(rain): split accompaniment into C4-G4 register lane', age: '26d' },
            { sha: '14e9b80', msg: 'tools(skyvalidate): flag same-key sustain ring overlaps', age: '30d' }
          ]
        },
        github: {
          repo: 'urza/skymusic',
          prs: [
            { num: 15, title: 'song(winter): 2-voice harp motif in split register lanes', state: 'open', ci: 'pass', plus: 138, minus: 12, age: '3d' },
            { num: 14, title: 'song(lanterns): ration A5/C6 peak & strict validation', state: 'merged', age: '19d' }
          ],
          issues: [
            { num: 9, title: 'Render sustain ring-time decay shading in skyrender', pinned: true, label: 'tooling', age: '24d' }
          ]
        },
        cards: [
          {
            id: 'sm-status',
            format: 'md',
            raw: `### Where I left off\n*Lanterns Over Golden Wasteland* passed \`skyvalidate --strict\` with 0 warnings and rendered 64-beat piano-roll slices.`
          },
          {
            id: 'sm-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Arrange winter duet motif in distinct register lanes\n- [ ] Add sustain ring-time overlay to skyrender`
          },
          { id: 'skymusic-card-commits', kind: 'commits', raw: '' },
          { id: 'skymusic-card-prs', kind: 'prs', raw: '' },
          { id: 'skymusic-card-issues', kind: 'issues', raw: '' }
        ]
      },

      sauna: {
        id: 'sauna',
        name: 'Backyard Cedar Sauna',
        accent: '#FAC761',
        cover: 'assets/sauna-cover.jpg',
        updated: '38d ago',
        shelfNote: 'Plans done (2.4×2.1m); waiting for spring thaw',
        git: null,
        gallery: {
          title: 'Site & Stove Reference',
          photos: [
            { src: 'assets/sauna-cover.jpg', label: 'Cedar Frame', caption: '2.4m × 2.1m western red cedar framing & stove clearance' },
            { src: 'assets/attic-oak-samples.jpg', label: 'Bench Wood', caption: 'Thermo-alder vs clear aspen bench slat finish samples' },
            { src: 'assets/attic-insulation.jpg', label: 'Foil & Wool', caption: '75mm rockwool wall cavity before aluminum sauna vapour foil' }
          ]
        },
        cards: [
          {
            id: 'sa-status',
            format: 'md',
            raw: `### Where I left off\n2.4m × 2.1m footprint and Harvia M3 stove clearances finalized. Waiting for frost to clear in March.`
          },
          {
            id: 'sa-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Order thermo-alder bench slats in early March\n- [ ] Pour 4 corner pier footings + gravel drain pit`
          },
          { id: 'sauna-card-gallery', kind: 'gallery', raw: '' }
        ]
      },

      unfeed: {
        id: 'unfeed',
        name: 'Unfeed',
        accent: '#6699CC',
        cover: UNFEED_COVER,
        updated: '27d ago',
        shelfNote: 'Running stable in Docker (42 MB RAM)',
        git: {
          repo: 'd3mina/unfeed',
          branch: 'main',
          commits: [
            { sha: 'f903a11', msg: 'chore(compose): trim container healthcheck interval', age: '27d' },
            { sha: 'a28c501', msg: 'feat(digest): batch morning 07:00 edition compiler', age: '31d' }
          ]
        },
        cards: [
          {
            id: 'uf-status',
            format: 'md',
            raw: `### Where I left off\nMorning 07:00 digest running steady across 64 feeds on homeserver.`
          },
          {
            id: 'uf-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Add per-feed regex mute rules in edition TOML\n- [ ] Support NIP-23 long-form articles`
          },
          { id: 'unfeed-card-commits', kind: 'commits', raw: '' }
        ]
      },

      orthopad: {
        id: 'orthopad',
        name: 'Split Ortho Pad',
        accent: '#99C794',
        cover: ORTHO_COVER,
        updated: '54d ago',
        shelfNote: 'Gerbers ready; batching JLCPCB shipping',
        git: {
          repo: 'urza/orthopad-pcb',
          branch: 'rev-b',
          commits: [
            { sha: '4c18d7a', msg: 'pcb(gerber): export Rev-B matte black mask & BOM', age: '54d' }
          ]
        },
        cards: [
          {
            id: 'op-status',
            format: 'md',
            raw: `### Where I left off\nDRC passes 0 errors on \`nice!nano\` + rotary encoder footprint. Batching JLCPCB order.`
          },
          {
            id: 'op-todo',
            format: 'md',
            raw: `### Next up\n- [ ] Upload Rev-B Gerber zip with sensor board batch\n- [ ] Flash ZMK keymap with encoder scroll layer`
          },
          { id: 'orthopad-card-commits', kind: 'commits', raw: '' }
        ]
      },

      // Historical archived projects (excluded from active columns, workspace counts, and shelf)
      nas: {
        id: 'nas',
        name: 'Home NAS & Offsite ZFS',
        accent: '#99C794',
        cover: NAS_COVER,
        updated: 'Nov 2026',
        shelfNote: 'Shipped & running unattended',
        git: null,
        archive: {
          status: 'finished',
          closedAt: 'Nov 2026',
          outcome: 'Mirrored 2×8TB ZFS pool + nightly encrypted Borg push running 45d trouble-free.'
        },
        cards: [
          {
            id: 'nas-1',
            format: 'md',
            raw: `### Final setup\n2×8TB mirrored ZFS pool on N100 mini-server (11W idle). Nightly \`borg create\` pushes encrypted snapshots to StorageBox.`
          },
          {
            id: 'nas-2',
            format: 'md',
            raw: `### Completed checklist\n- [x] Verify bare-metal restore from offsite Borg repo\n- [x] Wire SMART + ZFS scrub alert webhook\n- [x] Label drive bays & power bricks`
          }
        ]
      },

      tabtriage: {
        id: 'tabtriage',
        name: 'TabTriage Browser Add-on',
        accent: '#EC5F67',
        cover: TABTRIAGE_COVER,
        updated: 'Oct 2026',
        shelfNote: 'Killed early: native sidebar tabs were enough',
        git: null,
        archive: {
          status: 'cancelled',
          closedAt: 'Oct 2026',
          outcome: 'Native vertical sidebar tabs + plain bookmark folders solved 90% of the friction; stopped before scope creep.'
        },
        cards: [
          {
            id: 'tt-1',
            format: 'md',
            raw: `### Why cancelled\nBuilt a 1-day WebExtension spike for LLM tab clustering, then realized Firefox native vertical tabs + 4 folders needed zero maintenance.`
          }
        ]
      },

      espresso: {
        id: 'espresso',
        name: 'Kitchen Espresso Niche',
        accent: '#F9AE58',
        cover: 'assets/attic-oak-samples.jpg',
        updated: 'Aug 2026',
        shelfNote: 'Finished birch alcove & hidden plumbing',
        git: null,
        archive: {
          status: 'finished',
          closedAt: 'Aug 2026',
          outcome: 'Oiled birch-ply alcove, hidden 20A circuit, and direct rotary-pump water line finished.'
        },
        cards: [
          {
            id: 'esp-1',
            format: 'md',
            raw: `### Wrap-up notes\nBWT filtration cartridge under sink; replace next in **Aug 2027** (model \`Bestmax S\`).`
          }
        ]
      }
    }
  };
}
