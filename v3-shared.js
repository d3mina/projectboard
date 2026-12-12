// Shared Round-3 dataset, snippet renderer, and reusable Shelf + Card wiring.
// Locks in:
//   - Terminology: Shelf / Shelve / Open
//   - Prototype A visual header: picture header + thin colored border on every project column
//   - Prototype D narrow Shelf with direct-open on spine click (only top icon toggles Shelf width)
//   - urza/editor Mariana color palette & draggable .md / .txt / .html snippet cards

import { renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid, MARIANA_ACCENTS } from './v2-data.js';

export { renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid, MARIANA_ACCENTS };

export const V3_STORAGE_KEY = 'projectboard_v3_shelf_v1';

// Inline fallback SVG covers for projects that didn't have dedicated JPEG cover art in Round 2,
// so EVERY project opened from the Shelf has a rich picture header like Prototype A.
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

export const DEFAULT_V3_PROJECTS = [
  {
    id: 'vrtti',
    name: 'vrtti · editor',
    meta: 'Code · Local-first notes',
    accent: '#99C794',
    cover: 'assets/vrtti-cover.jpg',
    shelved: false,
    widthPx: 330,
    updated: '4h ago',
    shelfNote: 'Ready for v0.8 desktop titlebar polish',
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
      {
        id: 'vr-git',
        format: 'txt',
        raw: `repo: d3mina/editor (feat/tauri-titlebar)\nHEAD: fix(sync): guard WAL checkpoint during multi-device push\nboot: 38 ms cold load (target < 50 ms)`
      }
    ]
  },
  {
    id: 'yap',
    name: 'Yap · Community Chat',
    meta: 'Code · SignalR / PWA',
    accent: '#C695C6',
    cover: 'assets/yap-cover.jpg',
    shelved: false,
    widthPx: 330,
    updated: 'Yesterday',
    shelfNote: 'Testing 2MB vs 4MB chunk resume on 3G',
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
      {
        id: 'yap-note',
        format: 'txt',
        raw: `invariant: every UI change needs both Desktop popout and <=600px Phone bottom-sheet parity.`
      }
    ]
  },
  {
    id: 'attic',
    name: 'Attic Studio & Skylight',
    meta: 'IRL · House renovation',
    accent: '#F9AE58',
    cover: 'assets/attic-cover.jpg',
    shelved: false,
    widthPx: 370,
    updated: '5d ago',
    shelfNote: 'Waiting on Marek subpanel quote',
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
  {
    id: 'phonekeeb',
    name: 'PhoneKeeb · Radial',
    meta: 'Code · Gesture input',
    accent: '#5FB4B4',
    cover: 'assets/phonekeeb-cover.jpg',
    shelved: false,
    widthPx: 320,
    updated: '3d ago',
    shelfNote: 'Tuning thumb release center dead-zone',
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
  {
    id: 'relaybox',
    name: 'RelayBox · Drops',
    meta: 'Biz Idea · Discovery',
    accent: '#F97B58',
    cover: 'assets/relaybox-cover.jpg',
    shelved: false,
    widthPx: 320,
    updated: '14d ago',
    shelfNote: '4/6 advisor interviews done; smoke test next',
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

  // --- SHELVED PROJECTS (click spine in narrow Shelf to Open directly!) ---
  {
    id: 'skymusic',
    name: 'SkyMusic Studio',
    meta: 'Creative · 15-key harp',
    accent: '#6699CC',
    cover: 'assets/skymusic-cover.jpg',
    shelved: true,
    widthPx: 320,
    updated: '19d ago',
    shelfNote: 'Lanterns v2 validated; awaiting winter sheet',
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
  {
    id: 'sauna',
    name: 'Backyard Cedar Sauna',
    meta: 'IRL · Garden build',
    accent: '#FAC761',
    cover: 'assets/sauna-cover.jpg',
    shelved: true,
    widthPx: 320,
    updated: '38d ago',
    shelfNote: 'Plans done (2.4×2.1m); waiting for spring thaw',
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
  {
    id: 'unfeed',
    name: 'Unfeed · Calm Reader',
    meta: 'Code · Daily RSS/Nostr',
    accent: '#6699CC',
    cover: UNFEED_COVER,
    shelved: true,
    widthPx: 310,
    updated: '27d ago',
    shelfNote: 'Running stable in Docker (42 MB RAM)',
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
  {
    id: 'orthopad',
    name: 'Split Ortho Pad',
    meta: 'Hardware · KiCad Rev-B',
    accent: '#99C794',
    cover: ORTHO_COVER,
    shelved: true,
    widthPx: 310,
    updated: '54d ago',
    shelfNote: 'Gerbers ready; batching JLCPCB shipping',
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
];

export function loadV3Projects() {
  try {
    const raw = localStorage.getItem(V3_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_V3_PROJECTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return structuredClone(DEFAULT_V3_PROJECTS);
    return parsed;
  } catch {
    return structuredClone(DEFAULT_V3_PROJECTS);
  }
}

export function saveV3Projects(projects) {
  try {
    localStorage.setItem(V3_STORAGE_KEY, JSON.stringify(projects));
  } catch {}
}

export function resetV3Projects() {
  try {
    localStorage.removeItem(V3_STORAGE_KEY);
  } catch {}
  return structuredClone(DEFAULT_V3_PROJECTS);
}

// Renders a single project column's inner HTML (Prototype A picture header + thin colored border + draggable snippet cards)
export function renderProjectColumnInner(p, { editingKey, index, totalOpen, extraHeaderBtnHtml = '' }) {
  const cards = p.cards || [];
  return `
    <div class="col-cover" draggable="true" data-col-drag="${p.id}" data-zoom-src="${escapeHtml(p.cover)}" title="Drag header to reorder or drop onto Shelf · Double-click picture to zoom">
      <img class="col-cover-img" src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.name)}">
      <div class="col-cover-top">
        <span class="col-meta-pill"><i class="col-dot"></i><span class="col-meta-txt">${escapeHtml(p.meta)}</span></span>
        <div class="col-top-btns">
          ${extraHeaderBtnHtml}
          ${index > 0 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|-1" title="Move column left">←</button>` : ''}
          ${index < totalOpen - 1 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|1" title="Move column right">→</button>` : ''}
          <button class="col-hdr-btn" type="button" data-shelve="${p.id}" title="Shelve project off current view">Shelve →</button>
        </div>
      </div>
      <div class="col-cover-bottom">
        <h2 class="col-title">${escapeHtml(p.name)}</h2>
        <span class="col-age">${escapeHtml(p.updated)}</span>
      </div>
    </div>

    <div class="col-cards" data-cards-list="${p.id}">
      ${cards.map((card, cIdx) => {
        const key = `${p.id}|${card.id}`;
        if (editingKey === key) {
          return `
            <div class="snip-card">
              <div class="card-editor" data-editor="${key}">
                <textarea spellcheck="false">${escapeHtml(card.raw)}</textarea>
                <div class="card-editor-bar">
                  <select data-fmt>
                    <option value="md" ${card.format === 'md' ? 'selected' : ''}>.md</option>
                    <option value="txt" ${card.format === 'txt' ? 'selected' : ''}>.txt</option>
                    <option value="html" ${card.format === 'html' ? 'selected' : ''}>.html</option>
                  </select>
                  <div style="display:flex;gap:5px;">
                    <button class="st-btn" type="button" data-cancel-edit>Cancel</button>
                    <button class="st-btn is-active" type="button" data-save-edit="${key}">Save</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }
        return `
          <div class="snip-card" draggable="true" data-card="${key}">
            <div class="card-chrome">
              <span class="card-grip" title="Drag card up/down or into another column">⠿ <span class="fmt-tag">.${escapeHtml(card.format)}</span></span>
              <span class="card-tools">
                ${cIdx > 0 ? `<button class="tool-ico" type="button" data-card-step="${key}|-1" title="Move card up">↑</button>` : ''}
                ${cIdx < cards.length - 1 ? `<button class="tool-ico" type="button" data-card-step="${key}|1" title="Move card down">↓</button>` : ''}
                <button class="tool-ico" type="button" data-edit="${key}" title="Edit raw snippet">✎</button>
                <button class="tool-ico" type="button" data-del="${key}" title="Delete card">✕</button>
              </span>
            </div>
            <div class="card-body" data-dbl-edit="${key}">
              ${renderSnippet(card, p.id)}
            </div>
          </div>
        `;
      }).join('')}

      <div class="add-card-row">
        <button class="add-card-btn" type="button" data-add-card="${p.id}|md">+ .md</button>
        <button class="add-card-btn" type="button" data-add-card="${p.id}|txt">+ .txt</button>
        <button class="add-card-btn" type="button" data-add-card="${p.id}|html">+ .html</button>
      </div>
    </div>
  `;
}

// Renders the right-edge Shelf:
// - Top icon ONLY toggles narrow (52px) <-> wide (284px) Shelf width.
// - Clicking any project spine in the narrow Shelf OPENS that project directly onto the board!
export function renderShelfHtml(shelvedProjects, isWide) {
  return `
    <div class="shelf-top">
      <span class="shelf-heading">Shelf (${shelvedProjects.length})</span>
      <button class="shelf-width-btn" type="button" data-toggle-shelf-width title="${isWide ? 'Collapse Shelf to narrow spines' : 'Expand Shelf details'}">
        ${isWide ? '⇥' : '⇤'}
      </button>
    </div>

    <div class="shelf-spines" aria-label="Shelved projects (click any spine to open directly)">
      ${shelvedProjects.length === 0 ? `<span class="shelf-empty-v">Empty</span>` : shelvedProjects.map(p => `
        <button class="spine-btn" type="button" style="--accent:${p.accent}" data-open-proj="${p.id}" title="Click to Open &quot;${escapeHtml(p.name)}&quot; onto board">
          <img class="spine-thumb" src="${escapeHtml(p.cover)}" alt="">
          <span class="spine-text">${escapeHtml(p.name)}</span>
        </button>
      `).join('')}
    </div>

    <div class="shelf-wide-list">
      <div class="shelf-hint">Shelved off your current view. Click <strong>← Open</strong> (or click any spine when narrow) to bring a project back.</div>
      ${shelvedProjects.map(p => `
        <div class="shelf-card" draggable="true" data-shelf-drag="${p.id}" style="--accent:${p.accent}">
          <img class="shelf-card-thumb" src="${escapeHtml(p.cover)}" alt="">
          <div class="shelf-card-body">
            <div class="shelf-card-top">
              <span class="shelf-card-name">${escapeHtml(p.name)}</span>
              <button class="col-hdr-btn" type="button" data-open-proj="${p.id}">← Open</button>
            </div>
            <div class="shelf-card-note">${escapeHtml(p.shelfNote || p.meta)}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}
