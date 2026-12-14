// Shared seed dataset and localStorage helpers across all 3 ProjectBoard exploration prototypes.
// Kept zero-build and pure ES module so GitHub Pages serves everything directly without bundlers.

export const STORAGE_KEY = 'projectboard_explore_v1';

// Inline SVG data-URIs for the two parked projects without dedicated JPEG photos,
// ensuring every active and parked project has rich cover imagery out of the box.
const UNFEED_SVG = `data:image/svg+xml;utf8,` + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1a1033"/>
      <stop offset="55%" stop-color="#2d1b54"/>
      <stop offset="100%" stop-color="#121324"/>
    </linearGradient>
    <linearGradient id="card" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#a855f7" stop-opacity="0.35"/>
      <stop offset="100%" stop-color="#ec4899" stop-opacity="0.12"/>
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#bg)"/>
  <circle cx="650" cy="90" r="180" fill="#a855f7" opacity="0.16"/>
  <circle cx="140" cy="380" r="210" fill="#6366f1" opacity="0.14"/>
  <rect x="130" y="88" width="540" height="74" rx="16" fill="url(#card)" stroke="#c084fc" stroke-opacity="0.35"/>
  <circle cx="172" cy="125" r="15" fill="#e9d5ff" opacity="0.85"/>
  <rect x="205" y="112" width="240" height="10" rx="5" fill="#f3e8ff" opacity="0.8"/>
  <rect x="205" y="132" width="150" height="8" rx="4" fill="#d8b4fe" opacity="0.5"/>
  <rect x="160" y="186" width="480" height="74" rx="16" fill="#ffffff" fill-opacity="0.05" stroke="#a855f7" stroke-opacity="0.22"/>
  <circle cx="202" cy="223" r="15" fill="#c084fc" opacity="0.65"/>
  <rect x="235" y="210" width="280" height="10" rx="5" fill="#e9d5ff" opacity="0.6"/>
  <rect x="235" y="230" width="190" height="8" rx="4" fill="#c084fc" opacity="0.38"/>
  <rect x="190" y="284" width="420" height="74" rx="16" fill="#ffffff" fill-opacity="0.03" stroke="#a855f7" stroke-opacity="0.14"/>
  <circle cx="232" cy="321" r="15" fill="#a855f7" opacity="0.4"/>
  <rect x="265" y="308" width="200" height="10" rx="5" fill="#e9d5ff" opacity="0.4"/>
  <rect x="265" y="328" width="130" height="8" rx="4" fill="#c084fc" opacity="0.25"/>
</svg>`);

const ORTHOPAD_SVG = `data:image/svg+xml;utf8,` + encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 450">
  <defs>
    <linearGradient id="pcb" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0f2419"/>
      <stop offset="100%" stop-color="#132e1e"/>
    </linearGradient>
  </defs>
  <rect width="800" height="450" fill="url(#pcb)"/>
  <g stroke="#84cc16" stroke-opacity="0.25" stroke-width="2" fill="none">
    <path d="M80 90 H260 L310 140 H520 L580 80 H730"/>
    <path d="M80 350 H220 L290 280 H490 L550 340 H730"/>
    <path d="M150 50 V390 M650 50 V390"/>
  </g>
  <g transform="translate(185, 105)">
    ${Array.from({ length: 18 }, (_, i) => {
      const col = i % 6;
      const row = Math.floor(i / 6);
      const x = col * 72 + (col >= 3 ? 28 : 0);
      const y = row * 78;
      return `<rect x="${x}" y="${y}" width="58" height="58" rx="10" fill="#1a3a27" stroke="#a3e635" stroke-opacity="0.65" stroke-width="2"/>
              <rect x="${x + 17}" y="${y + 17}" width="24" height="24" rx="4" fill="#84cc16" fill-opacity="0.28"/>`;
    }).join('')}
  </g>
  <circle cx="118" cy="90" r="6" fill="#bef264"/>
  <circle cx="685" cy="340" r="6" fill="#bef264"/>
</svg>`);

export const DEFAULT_PROJECTS = [
  {
    id: 'vrtti',
    name: 'vrtti · Encrypted Notes',
    tagline: 'Local-first age/Ed25519 editor & sync spaces',
    category: 'code',
    categoryLabel: 'Code · PWA / .NET 10',
    state: 'active',
    spotlight: true,
    accent: '#10b981',
    cover: 'assets/vrtti-cover.jpg',
    daysSinceUpdate: 0,
    updatedLabel: '4h ago',
    // hillPosition: 0..100 where 0..49 is Uphill (figuring out), 50 is Peak, 51..100 is Downhill (executing)
    hillPosition: 82,
    modeBadge: 'Downhill · Shipping',
    status: 'Age/Ed25519 sync space conflict merge cleanly resolves offline edits. Ready to polish Tauri Linux/Windows titlebar drag region and ship v0.8.',
    history: [
      { when: 'Today, 14:20', text: 'Offline merge conflict resolver verified against concurrent SQLite WAL writes.' },
      { when: '3d ago', text: 'Upstream PR #42 merged; cleaned up CodeMirror 6 keymap bindings.' },
      { when: 'Nov 29', text: 'Initial Ed25519 device invite handshake working end-to-end.' }
    ],
    github: {
      repo: 'd3mina/editor',
      branch: 'feat/tauri-titlebar',
      commitsRecent: 6,
      ci: 'passing',
      lastCommit: 'fix(sync): guard WAL checkpoint during multi-device push',
      llmDraft: 'Merged WAL checkpoint guard (6 commits on feat/tauri-titlebar, CI green). Only Tauri window drag-region CSS and ASD-STE100 sync guide remain before tagging v0.8.'
    },
    todos: [
      { id: 'v1', text: 'Polish Tauri custom titlebar drag region on Wayland & Win11', done: false },
      { id: 'v2', text: 'Write simplified technical guide for Sync Spaces invite flow', done: false },
      { id: 'v3', text: 'Verify zero-RTT cold boot with 2,000 encrypted notes', done: false },
      { id: 'v4', text: 'Guard SQLite WAL checkpoint under concurrent push', done: true }
    ],
    metric: { label: 'Cold Boot', value: '38 ms', progress: 92, sub: 'Target < 50 ms on 2k notes' },
    swatches: ['#10b981', '#064e3b', '#d1fae5', '#1f2937'],
    notes: 'Keep zero-build ES module constraint strict — no bundler step allowed.'
  },
  {
    id: 'yap',
    name: 'Yap · Community Chat',
    tagline: 'Self-hosted real-time voice & chat for slow networks',
    category: 'code',
    categoryLabel: 'Code · SignalR / PWA',
    state: 'active',
    spotlight: false,
    accent: '#8b5cf6',
    cover: 'assets/yap-cover.jpg',
    daysSinceUpdate: 1,
    updatedLabel: 'Yesterday',
    hillPosition: 68,
    modeBadge: 'Downhill · Executing',
    status: 'Offline outbox & IndexedDB zero-RTT cache landed on main. Choosing chunk size (2MB vs 4MB) for resumable mobile video uploads on spotty 3G.',
    history: [
      { when: 'Yesterday', text: 'Optimistic offline message outbox survives full browser reload.' },
      { when: '5d ago', text: 'Unified bottom-sheet GIF/Emoji picker touch gestures below 600px.' }
    ],
    github: {
      repo: 'd3mina/yap',
      branch: 'feat/resumable-uploads',
      commitsRecent: 4,
      ci: 'passing',
      lastCommit: 'feat(upload): Tus-style chunked Range PATCH endpoint',
      llmDraft: 'Range PATCH upload endpoint is live on feat/resumable-uploads (4 commits). Next bottleneck: iOS Safari background tab suspension mid-chunk and bottom-sheet keyboard inset.'
    },
    todos: [
      { id: 'y1', text: 'Test 2MB chunk resume over throttled 3G network profile', done: false },
      { id: 'y2', text: 'Fix iOS Safari virtual keyboard overlap on GIF bottom sheet', done: false },
      { id: 'y3', text: 'Publish multi-arch Docker image (amd64 + arm64)', done: false },
      { id: 'y4', text: 'Zero-RTT IndexedDB channel history hydration', done: true }
    ],
    metric: { label: '3G Resume', value: '99.2%', progress: 78, sub: 'Chunk recovery pass rate' },
    swatches: ['#8b5cf6', '#3b1d7a', '#ddd6fe', '#1e1b2e'],
    notes: 'Every UI flow needs both Desktop popout and <=600px Phone bottom-sheet parity.'
  },
  {
    id: 'attic',
    name: 'Attic Studio & Skylight',
    tagline: 'South-roof skylight, acoustic drywall & oak floor',
    category: 'irl',
    categoryLabel: 'IRL · House Project',
    state: 'active',
    spotlight: false,
    accent: '#f59e0b',
    cover: 'assets/attic-cover.jpg',
    extraImages: ['assets/attic-skylight-detail.jpg'],
    daysSinceUpdate: 5,
    updatedLabel: '5d ago',
    hillPosition: 46,
    modeBadge: 'Waiting · Quote',
    status: 'Collar ties reinforced and skylight curb framed; roofer confirmed flashing delivery Tuesday. Waiting on Marek (electrician) quote for 3-circuit subpanel.',
    history: [
      { when: '5d ago', text: 'Finished double-rafter header framing for 114×140cm skylight.' },
      { when: '12d ago', text: 'Cleared old mineral wool & mapped conduit run to main breaker.' }
    ],
    github: null,
    todos: [
      { id: 'a1', text: 'Call Marek Monday morning if subpanel quote not in inbox', done: false },
      { id: 'a2', text: 'Order 18 sheets 15mm acoustic drywall + vapour membrane', done: false },
      { id: 'a3', text: 'Compare Natural Oak vs Smoked Oak floor oil samples in daylight', done: false },
      { id: 'a4', text: 'Reinforce south rafters & collar ties around opening', done: true }
    ],
    metric: { label: 'Budget Used', value: '€3,420', progress: 62, sub: 'of €5,500 target · flashing paid' },
    swatches: ['#d97706', '#e7dcc8', '#78716c', '#292524'],
    notes: 'Skylight rough opening: 1160 × 1420 mm. Keep spare flashing apron in garage.'
  },
  {
    id: 'phonekeeb',
    name: 'PhoneKeeb · Radial Input',
    tagline: 'Continuous thumb-wheel gesture keyboard + EN/CS scorer',
    category: 'code',
    categoryLabel: 'Code · Mobile UX / LM',
    state: 'active',
    spotlight: false,
    accent: '#06b6d4',
    cover: 'assets/phonekeeb-cover.jpg',
    daysSinceUpdate: 3,
    updatedLabel: '3d ago',
    hillPosition: 34,
    modeBadge: 'Uphill · Tuning',
    status: 'Bilingual Czech + English trigram scorer hits 91.4% top-3 accuracy in bench.html. Still tuning center dead-zone radius when thumb lifts fast.',
    history: [
      { when: '3d ago', text: 'Added interactive typing game benchmark & bigram pruning script.' },
      { when: '9d ago', text: 'Mapped 8vim-inspired sector transitions for diacritics.' }
    ],
    github: {
      repo: 'd3mina/phonekeeb',
      branch: 'main',
      commitsRecent: 3,
      ci: 'passing',
      lastCommit: 'perf(lm): quantize CS trigram weights to Uint16 table',
      llmDraft: 'Quantized Czech trigram table on main (3 commits, down 42% RAM). Remaining uphill problem: false sector triggers during rapid thumb return across center dead-zone.'
    },
    todos: [
      { id: 'p1', text: 'Tune dynamic dead-zone hysteresis based on swipe velocity', done: false },
      { id: 'p2', text: 'Prune Czech trigram bundle below 2.5 MB gzipped', done: false },
      { id: 'p3', text: 'Record 50-phrase WPM progression curve on physical phone', done: false },
      { id: 'p4', text: 'Build SVG radial sector trail visualizer', done: true }
    ],
    metric: { label: 'Top-3 Hit Rate', value: '91.4%', progress: 91, sub: 'CS + EN mixed benchmark' },
    swatches: ['#06b6d4', '#164e63', '#cffafe', '#0f172a'],
    notes: 'Test one-handed right-thumb reach on 6.1" and 6.7" widths.'
  },
  {
    id: 'relaybox',
    name: 'RelayBox · Client Drops',
    tagline: 'Zero-login age-encrypted file drop links for consultants',
    category: 'biz',
    categoryLabel: 'Biz Idea · Discovery',
    state: 'active',
    spotlight: false,
    accent: '#f43f5e',
    cover: 'assets/relaybox-cover.jpg',
    daysSinceUpdate: 14,
    updatedLabel: '14d ago',
    hillPosition: 22,
    modeBadge: 'Uphill · Exploring',
    status: 'Interviewed 4 independent tax/legal advisors — all hate forcing clients to create portal accounts; loved "one branded link, browser-encrypted zip". Pricing tier still undecided.',
    history: [
      { when: '14d ago', text: 'Call #4 with Martina (tax advisor): willing to pay €15/mo for custom domain.' },
      { when: '21d ago', text: 'Mapped competitor matrix: Tresorit, SendSafely, FileRequest Pro.' }
    ],
    github: null,
    todos: [
      { id: 'r1', text: 'Ship 1-page smoke-test landing page (€12/mo vs €59/yr)', done: false },
      { id: 'r2', text: 'DM 2 boutique law offices for 15-min workflow check', done: false },
      { id: 'r3', text: 'Prototype client-side WebCrypto zip before writing backend', done: false },
      { id: 'r4', text: 'Complete 4 discovery interviews with accountants', done: true }
    ],
    metric: { label: 'Validation', value: '4 / 6 calls', progress: 67, sub: '14d idle — nudge or park?' },
    swatches: ['#f43f5e', '#881337', '#ffe4e6', '#1e1b26'],
    notes: 'Core wedge: zero recipient signup + automatic 14-day shred receipt.'
  },

  // --- PARKED PROJECTS (Shelf / Cabinet / Crate) ---
  {
    id: 'skymusic',
    name: 'SkyMusic · Song Studio',
    tagline: '15-key harp compositions & piano-roll validator',
    category: 'biz',
    categoryLabel: 'Creative · Music Tooling',
    state: 'parked',
    spotlight: false,
    accent: '#38bdf8',
    cover: 'assets/skymusic-cover.jpg',
    daysSinceUpdate: 19,
    updatedLabel: 'Parked 19d ago',
    parkedReason: 'Lanterns v2 passed skyvalidate --strict; parked until winter seasonal harp arrives.',
    hillPosition: 75,
    modeBadge: 'Parked · Seasonal',
    status: 'Lanterns Over Golden Wasteland v2 validated cleanly with 0 warnings and rendered 64-beat piano-roll slices.',
    history: [
      { when: '19d ago', text: 'Exported high-on-top PNG slices & archived arrangement notes.' }
    ],
    github: null,
    todos: [
      { id: 's1', text: 'Transcribe winter duet motif into register lanes (C4..G4 / C5..C6)', done: false },
      { id: 's2', text: 'Add sustain ring-time heatmap overlay to skyrender', done: false }
    ],
    metric: { label: 'Validated Songs', value: '14 songs', progress: 100, sub: '0 strict lint warnings' },
    swatches: ['#38bdf8', '#0c4a6e', '#fef08a', '#0f172a'],
    notes: 'Ration A5/B5/C6 strictly for chorus climax.'
  },
  {
    id: 'sauna',
    name: 'Backyard Cedar Sauna',
    tagline: '2.4×2.1m outdoor wood-fired sauna & cold shower',
    category: 'irl',
    categoryLabel: 'IRL · Garden Build',
    state: 'parked',
    spotlight: false,
    accent: '#ea580c',
    cover: 'assets/sauna-cover.jpg',
    daysSinceUpdate: 38,
    updatedLabel: 'Parked 38d ago',
    parkedReason: 'Ground frozen — gravel pad & thermo-spruce order parked until late March thaw.',
    hillPosition: 40,
    modeBadge: 'Parked · Weather',
    status: 'Floor plan (2.4m × 2.1m) and Harvia M3 stove clearance finalized. Waiting for spring thaw to pour corner piers.',
    history: [
      { when: '38d ago', text: 'Staked NE garden corner & measured chimney setback from fence.' }
    ],
    github: null,
    todos: [
      { id: 'b1', text: 'Order thermo-treated alder bench slats in early March', done: false },
      { id: 'b2', text: 'Dig 4 frost-line concrete pier footings + drain gravel pit', done: false }
    ],
    metric: { label: 'Est. Timber', value: '€2,850', progress: 30, sub: 'Drawings complete' },
    swatches: ['#ea580c', '#7c2d12', '#fed7aa', '#1c1917'],
    notes: 'Two-tier bench height: upper 105cm from ceiling.'
  },
  {
    id: 'unfeed',
    name: 'Unfeed · Calm Digest',
    tagline: 'Batch-once-daily RSS & Nostr reader without infinite scroll',
    category: 'code',
    categoryLabel: 'Code · .NET 10 / Docker',
    state: 'parked',
    spotlight: false,
    accent: '#a855f7',
    cover: UNFEED_SVG,
    daysSinceUpdate: 27,
    updatedLabel: 'Parked 27d ago',
    parkedReason: 'Running rock-solid in home Docker for 4 weeks; zero maintenance needed right now.',
    hillPosition: 95,
    modeBadge: 'Parked · Stable',
    status: 'Morning 07:00 edition compiler works reliably across 64 feeds. No active work needed unless adding Nostr long-form articles.',
    history: [
      { when: '27d ago', text: 'Deployed compose.yaml to homeserver; memory steady at 42 MB.' }
    ],
    github: {
      repo: 'd3mina/unfeed',
      branch: 'main',
      commitsRecent: 0,
      ci: 'passing',
      lastCommit: 'chore: trim container healthcheck interval',
      llmDraft: 'Zero commits in 27 days; container health green. Safe to keep parked until v2 keyword mute rules.'
    },
    todos: [
      { id: 'u1', text: 'Add per-feed regex mute filter in edition TOML', done: false },
      { id: 'u2', text: 'Support NIP-23 long-form markdown posts', done: false }
    ],
    metric: { label: 'Uptime', value: '27 days', progress: 100, sub: '42 MB RAM on homeserver' },
    swatches: ['#a855f7', '#4c1d95', '#f3e8ff', '#13111c'],
    notes: 'Intentionally boring software — resist adding real-time push.'
  },
  {
    id: 'orthopad',
    name: 'Split Ortho Macro Pad',
    tagline: 'Low-profile wireless Choc v2 18-key CAD/music pad',
    category: 'irl',
    categoryLabel: 'Hardware · KiCad PCB',
    state: 'parked',
    spotlight: false,
    accent: '#84cc16',
    cover: ORTHOPAD_SVG,
    daysSinceUpdate: 54,
    updatedLabel: 'Parked 54d ago',
    parkedReason: 'KiCad Rev-B Gerber routed; waiting to batch JLCPCB shipping with 2 other boards.',
    hillPosition: 60,
    modeBadge: 'Parked · Batching',
    status: 'DRC passes 0 errors on nice!nano v2 footprint + rotary encoder. Holding fabrication order to combine DHL shipping.',
    history: [
      { when: '54d ago', text: 'Exported Rev-B Gerbers & BOM CSV for matte black solder mask.' }
    ],
    github: null,
    todos: [
      { id: 'o1', text: 'Upload Gerber zip to JLCPCB once sensor board is ready', done: false },
      { id: 'o2', text: 'Flash ZMK keymap with encoder scroll layer', done: false }
    ],
    metric: { label: 'PCB Routing', value: '100%', progress: 80, sub: 'DRC 0 errors · Gerbers ready' },
    swatches: ['#84cc16', '#365314', '#ecfccb', '#141a12'],
    notes: 'Check Choc spacing (18mm × 17mm) on 1:1 paper print before ordering.'
  }
];

export function loadProjects() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_PROJECTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return structuredClone(DEFAULT_PROJECTS);
    return parsed;
  } catch {
    return structuredClone(DEFAULT_PROJECTS);
  }
}

export function saveProjects(projects) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore storage quota errors in private browsing modes.
  }
}

export function resetProjects() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
  return structuredClone(DEFAULT_PROJECTS);
}

export function uid(prefix = 'id') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}
