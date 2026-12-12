// Shared Round-5 dataset & Virtual-Desktop Workspaces state engine.
// Key principles:
// - "Project is just project": NO project types/categories anywhere.
// - Projects live in a shared pool (edits to cards/todos apply everywhere that project appears).
// - Workspaces (Discord-style left rail) work like virtual desktops:
//   - Many-to-many: one project can belong to multiple workspaces.
//   - Each workspace independently remembers its project order, open vs. shelved set, and per-column widths!
// - Optional `git` object on projects that have a repository (recent commits, branch, working-tree status).

import { renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid, MARIANA_ACCENTS } from './v2-data.js';

export { renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid, MARIANA_ACCENTS };

export const V5_STORAGE_KEY = 'projectboard_v5_workspaces_v1';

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

export const DEFAULT_V5_STATE = {
  minimapHeight: 42,
  activeWorkspaceId: 'ws-main',
  workspaces: [
    {
      id: 'ws-main',
      short: 'ALL',
      name: 'Main Overview',
      accent: '#F9AE58',
      // Order of all projects included in this workspace (open + shelved)
      projectIds: ['vrtti', 'yap', 'attic', 'phonekeeb', 'relaybox', 'skymusic', 'sauna', 'unfeed', 'orthopad'],
      shelvedIds: ['skymusic', 'sauna', 'unfeed', 'orthopad'],
      widths: { vrtti: 350, yap: 350, attic: 380, phonekeeb: 330, relaybox: 330, skymusic: 330, sauna: 330, unfeed: 320, orthopad: 320 }
    },
    {
      id: 'ws-dev',
      short: 'DEV',
      name: 'Software & Repos',
      accent: '#99C794',
      // Notice vrtti, yap, phonekeeb, unfeed appear in BOTH Main Overview and DEV with their own widths!
      projectIds: ['vrtti', 'yap', 'phonekeeb', 'unfeed'],
      shelvedIds: ['unfeed'],
      widths: { vrtti: 440, yap: 420, phonekeeb: 380, unfeed: 340 }
    },
    {
      id: 'ws-home',
      short: 'IRL',
      name: 'House & Workshop',
      accent: '#6699CC',
      projectIds: ['attic', 'sauna', 'orthopad'],
      shelvedIds: [],
      widths: { attic: 480, sauna: 380, orthopad: 360 }
    },
    {
      id: 'ws-ship',
      short: 'NEXT',
      name: 'This Week Focus',
      accent: '#C695C6',
      projectIds: ['vrtti', 'attic', 'relaybox'],
      shelvedIds: [],
      widths: { vrtti: 460, attic: 460, relaybox: 380 }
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
        ahead: 2,
        dirtyFiles: ['src-tauri/src/window.rs', 'app/app.css'],
        activity14d: [0, 2, 1, 0, 3, 4, 1, 0, 2, 5, 3, 1, 4, 6],
        commits: [
          { sha: 'e84c21a', msg: 'fix(sync): guard WAL checkpoint during multi-device push', age: '4h', author: 'd3mina', agent: true, plus: 42, minus: 11 },
          { sha: '91b0f4d', msg: 'feat(tauri): custom frameless drag region for Linux Wayland', age: '1d', author: 'urza', agent: false, plus: 86, minus: 24 },
          { sha: '7c3e109', msg: 'perf(boot): defer space-invite key parse until drawer opens', age: '2d', author: 'd3mina', agent: true, plus: 31, minus: 39 },
          { sha: '402a8f1', msg: 'docs(ste100): tighten sync conflict dialog copy', age: '4d', author: 'urza', agent: false, plus: 18, minus: 16 }
        ]
      },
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
        }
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
        ahead: 1,
        dirtyFiles: ['Yap/Endpoints/UploadEndpoints.cs'],
        activity14d: [1, 0, 0, 2, 3, 0, 1, 4, 2, 0, 1, 3, 4, 2],
        commits: [
          { sha: 'c39d820', msg: 'feat(upload): Tus-style chunked Range PATCH endpoint', age: '1d', author: 'd3mina', agent: true, plus: 144, minus: 22 },
          { sha: '5f11a08', msg: 'fix(ios): keep GIF bottom-sheet above visualViewport keyboard', age: '3d', author: 'urza', agent: false, plus: 37, minus: 14 },
          { sha: '19ab44e', msg: 'perf(cache): hydrate last 80 channel messages from IndexedDB', age: '5d', author: 'd3mina', agent: true, plus: 92, minus: 41 },
          { sha: '08e7c12', msg: 'chore(docker): multi-arch buildx workflow for arm64', age: '6d', author: 'urza', agent: false, plus: 29, minus: 8 }
        ]
      },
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
        }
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
          id: 'at-detail',
          format: 'html',
          raw: `<div style="display:flex;gap:10px;align-items:center;">
  <img src="assets/attic-skylight-detail.jpg" alt="Flashing detail" style="width:78px;height:58px;object-fit:cover;border-radius:5px;flex-shrink:0;">
  <div style="flex:1;min-width:0;font-size:12px;">
    <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
      <span>Budget: <strong>€3,420</strong> / €5,500</span>
      <span style="color:#A6ACB9;">62%</span>
    </div>
    <div style="height:5px;background:#22262A;border-radius:99px;overflow:hidden;margin-bottom:5px;">
      <div style="width:62%;height:100%;background:#F9AE58;"></div>
    </div>
    <div style="font-size:11px;color:#A6ACB9;">Opening: 1160 × 1420 mm</div>
  </div>
</div>`
        }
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
        ahead: 0,
        dirtyFiles: [],
        activity14d: [0, 0, 2, 1, 0, 3, 2, 0, 0, 1, 4, 2, 0, 3],
        commits: [
          { sha: 'b72e901', msg: 'perf(lm): quantize CS trigram weights to Uint16 table', age: '3d', author: 'd3mina', agent: true, plus: 68, minus: 53 },
          { sha: '64d10ca', msg: 'feat(game): add 50-phrase WPM progression benchmark', age: '4d', author: 'urza', agent: false, plus: 115, minus: 12 },
          { sha: '2a9f773', msg: 'fix(wheel): smooth SVG sector highlight on diagonal swipe', age: '7d', author: 'urza', agent: false, plus: 24, minus: 19 }
        ]
      },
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
        }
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
      cards: [
        {
          id: 'rb-status',
          format: 'md',
          raw: `### Where I left off\nInterviewed 4 tax/legal advisors — all hate client portal logins; loved *"one branded link, browser-encrypted zip"*. Pricing model still open.`
        },
        {
          id: 'rb-todo',
          format: 'md',
          raw: `### Next up\n- [ ] Put up 1-page smoke test (€12/mo vs €59/yr)\n- [ ] DM 2 boutique law offices for 15-min workflow check\n- [x] Complete 4 accountant discovery calls`
        }
      ]
    },
    skymusic: {
      id: 'skymusic',
      name: 'SkyMusic Studio',
      accent: '#6699CC',
      cover: 'assets/skymusic-cover.jpg',
      updated: '19d ago',
      shelfNote: 'Lanterns v2 validated; awaiting winter sheet',
      git: {
        repo: 'urza/skymusic',
        branch: 'main',
        ahead: 0,
        dirtyFiles: [],
        activity14d: [1, 2, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0],
        commits: [
          { sha: '8d12f44', msg: 'song(lanterns): ration A5/C6 climax & pass skyvalidate --strict', age: '19d', author: 'd3mina', agent: true, plus: 210, minus: 84 },
          { sha: '3109b2c', msg: 'tools(skyrender): add --high-on-top 64-beat slice flag', age: '22d', author: 'urza', agent: false, plus: 54, minus: 9 }
        ]
      },
      cards: [
        {
          id: 'sm-status',
          format: 'md',
          raw: `### Where I left off\n*Lanterns Over Golden Wasteland v2* passed \`skyvalidate --strict\` with 0 warnings and rendered 64-beat piano-roll slices.`
        },
        {
          id: 'sm-todo',
          format: 'md',
          raw: `### Next up\n- [ ] Arrange winter duet motif in distinct register lanes\n- [ ] Add sustain ring-time overlay to skyrender`
        }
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
        }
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
        ahead: 0,
        dirtyFiles: [],
        activity14d: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        commits: [
          { sha: 'f903a11', msg: 'chore(compose): trim container healthcheck interval', age: '27d', author: 'urza', agent: false, plus: 4, minus: 4 },
          { sha: 'a28c501', msg: 'feat(digest): batch morning 07:00 edition compiler', age: '31d', author: 'd3mina', agent: true, plus: 176, minus: 38 }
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
        }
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
        ahead: 0,
        dirtyFiles: [],
        activity14d: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
        commits: [
          { sha: '4c18d7a', msg: 'pcb(gerber): export Rev-B matte black mask & BOM', age: '54d', author: 'urza', agent: false, plus: 312, minus: 94 }
        ]
      },
      cards: [
        {
          id: 'op-status',
          format: 'md',
          raw: `### Where I left off\nDRC passes 0 errors on \`nice!nano v2\` + rotary encoder footprint. Batching JLCPCB order.`
        },
        {
          id: 'op-todo',
          format: 'md',
          raw: `### Next up\n- [ ] Upload Rev-B Gerber zip with sensor board batch\n- [ ] Flash ZMK keymap with encoder scroll layer`
        }
      ]
    }
  }
};

export function loadV5State() {
  try {
    const raw = localStorage.getItem(V5_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_V5_STATE);
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.projects) {
      return structuredClone(DEFAULT_V5_STATE);
    }
    return parsed;
  } catch {
    return structuredClone(DEFAULT_V5_STATE);
  }
}

export function saveV5State(appState) {
  try {
    localStorage.setItem(V5_STORAGE_KEY, JSON.stringify(appState));
  } catch {}
}

export function resetV5State() {
  try {
    localStorage.removeItem(V5_STORAGE_KEY);
  } catch {}
  return structuredClone(DEFAULT_V5_STATE);
}

export function getActiveWorkspace(appState) {
  return appState.workspaces.find(w => w.id === appState.activeWorkspaceId) || appState.workspaces[0];
}

export function getWorkspaceLists(appState) {
  const ws = getActiveWorkspace(appState);
  const shelvedSet = new Set(ws.shelvedIds || []);
  const allInWs = (ws.projectIds || []).map(id => appState.projects[id]).filter(Boolean);
  return {
    ws,
    openProjects: allInWs.filter(p => !shelvedSet.has(p.id)),
    shelvedProjects: allInWs.filter(p => shelvedSet.has(p.id))
  };
}

// Compact SVG icons for the 4 quick resize presets (Fit, Equal, Compact, Wide)
export const RESIZE_ICONS = {
  fit: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M2 3v10M14 3v10M5 8h6M5 8l2-2M5 8l2 2M11 8L9 6M11 8l-2 2"/></svg>`,
  equal: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4"><rect x="2" y="3" width="3.3" height="10" rx="0.8"/><rect x="6.35" y="3" width="3.3" height="10" rx="0.8"/><rect x="10.7" y="3" width="3.3" height="10" rx="0.8"/></svg>`,
  compact: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.3"><rect x="1.5" y="3" width="2.4" height="10" rx="0.6"/><rect x="5" y="3" width="2.4" height="10" rx="0.6"/><rect x="8.5" y="3" width="2.4" height="10" rx="0.6"/><rect x="12" y="3" width="2.4" height="10" rx="0.6"/></svg>`,
  wide: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="2" y="3" width="5.2" height="10" rx="1"/><rect x="8.8" y="3" width="5.2" height="10" rx="1"/></svg>`
};
