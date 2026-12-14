// Shared Round-9 dataset & helpers building on the converged Prototype V baseline:
// 1. Unobtrusive Archive for Finished ('finished') and Cancelled ('cancelled') projects
// 2. AI Conversations data pushed per project (overview of last X agent sessions)
// 3. Inline "+ Add todo..." creation directly inside Markdown checklist cards & phone Todos tray
// 4. GitHub PRs (open + last merged) & Issues (pinned + last open)
// 5. Multi-photo inline Gallery card data for non-code / physical projects

import {
  buildDefaultV6State, renderSnippet, toggleMarkdownCheckbox,
  escapeHtml, uid, MARIANA_ACCENTS, RESIZE_ICONS, SEARCH_SVG,
  renderGitSeamHtml, renderGitCardHtml, firstLinePreview, countOpenTodos
} from './v6-shared.js';
import { ICONS } from './v7-shared.js';

export {
  renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid,
  MARIANA_ACCENTS, RESIZE_ICONS, SEARCH_SVG, ICONS,
  renderGitSeamHtml, renderGitCardHtml, firstLinePreview, countOpenTodos
};

export const V9_STORAGE_KEY = 'projectboard_v9_converged_explore_v1';

// Appends a new "- [ ] <text>" line directly into a Markdown card's raw text.
// Inserts right after the last open "- [ ]" item (or before the first "- [x]" item)
// so newly added todos stay grouped with active tasks instead of sinking below completed ones.
export function appendTodoToMarkdown(raw, todoText) {
  const clean = String(todoText ?? '').trim();
  if (!clean) return raw;
  const lines = String(raw ?? '').split('\n');
  const newLine = `- [ ] ${clean}`;

  let lastOpenIdx = -1;
  let firstDoneIdx = -1;
  lines.forEach((ln, idx) => {
    const t = ln.trim();
    if (/^[-*]\s+\[ \]\s+/.test(t)) lastOpenIdx = idx;
    else if (firstDoneIdx === -1 && /^[-*]\s+\[[xX]\]\s+/.test(t)) firstDoneIdx = idx;
  });

  if (lastOpenIdx >= 0) {
    lines.splice(lastOpenIdx + 1, 0, newLine);
  } else if (firstDoneIdx >= 0) {
    lines.splice(firstDoneIdx, 0, newLine);
  } else {
    if (lines.length && lines[lines.length - 1].trim() !== '') lines.push(newLine);
    else lines.splice(Math.max(0, lines.length - 1), 0, newLine);
  }
  return lines.join('\n');
}

// Appends a todo to a project's primary checklist Markdown card (creating one if none exists).
export function addTodoToProject(project, todoText) {
  const clean = String(todoText ?? '').trim();
  if (!clean || !project) return null;
  project.cards = project.cards || [];
  let target = project.cards.find(c => c.format === 'md' && /^[-*]\s+\[[ xX]\]/m.test(c.raw));
  if (!target) {
    target = { id: uid('todo'), format: 'md', raw: `### Next up\n- [ ] ${clean}` };
    project.cards.push(target);
  } else {
    target.raw = appendTodoToMarkdown(target.raw, clean);
  }
  project.updated = 'Just now';
  return target.id;
}

// Wraps renderSnippet so any Markdown card containing task checkboxes gets an inline "+ Add todo…" input row.
export function renderCardBodyWithTodoAdd(card, projectId) {
  const html = renderSnippet(card, projectId);
  if ((card.format || 'md') !== 'md' || !/^[-*]\s+\[[ xX]\]/m.test(card.raw || '')) {
    return html;
  }
  return `
    ${html}
    <form class="todo-add-form" data-add-todo-card="${escapeHtml(projectId)}|${escapeHtml(card.id)}">
      <span class="todo-add-plus" aria-hidden="true">+</span>
      <input class="todo-add-input" type="text" placeholder="Add todo…" aria-label="Add new todo">
      <button class="todo-add-btn" type="submit">Add</button>
    </form>
  `;
}

// Phone "With Todos" tray renderer with live checkboxes + inline "+ Add todo…" input
export function renderPhoneTodosTrayHtml(p) {
  const rows = [];
  (p.cards || []).forEach(card => {
    if (card.format !== 'md') return;
    card.raw.split('\n').forEach((line, lineIdx) => {
      const m = line.trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (!m) return;
      rows.push({ cardId: card.id, lineIdx, done: m[1].toLowerCase() === 'x', text: m[2] });
    });
  });

  const openRows = rows.filter(r => !r.done);
  const doneRows = rows.filter(r => r.done);
  const ordered = [...openRows, ...doneRows.slice(0, 2)];

  const listHtml = ordered.length === 0
    ? `<div class="mid-todos-empty">No todos yet.</div>`
    : `
      <ul class="md-list mid-todos-list">
        ${ordered.map(r => `
          <li class="md-task ${r.done ? 'is-done' : ''}">
            <label>
              <input type="checkbox" ${r.done ? 'checked' : ''} data-md-check="${escapeHtml(p.id)}|${escapeHtml(r.cardId)}|${r.lineIdx}">
              <span>${escapeHtml(r.text.replace(/`([^`]+)`/g, '$1'))}</span>
            </label>
          </li>
        `).join('')}
      </ul>
    `;

  return `
    ${listHtml}
    <form class="todo-add-form phone-todo-form" data-add-todo-proj="${escapeHtml(p.id)}">
      <span class="todo-add-plus" aria-hidden="true">+</span>
      <input class="todo-add-input" type="text" placeholder="Add todo…" aria-label="Add todo to ${escapeHtml(p.name)}">
      <button class="todo-add-btn" type="submit">Add</button>
    </form>
  `;
}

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

export function buildDefaultV9State() {
  const base = buildDefaultV6State();

  // 1. Enrich coding projects with GitHub PRs (open + last merged) & Issues (pinned + last open)
  base.projects.vrtti.github = {
    repo: 'd3mina/editor',
    prs: [
      { num: 48, title: 'feat(tauri): Wayland & Win11 custom titlebar drag region', state: 'open', ci: 'pass', plus: 184, minus: 29, age: '2h' },
      { num: 49, title: 'docs(spaces): 60-second Sync Spaces invite guide', state: 'draft', ci: 'run', plus: 92, minus: 14, age: '1h' },
      { num: 46, title: 'fix(sync): serialize WAL checkpoint during multi-device push', state: 'merged', age: '4h' },
      { num: 43, title: 'perf(boot): lazy-load age invite key parser', state: 'merged', age: '2d' }
    ],
    issues: [
      { num: 19, title: 'Audit age/Ed25519 key rotation & offline recovery UX', pinned: true, label: 'security', age: '11d' },
      { num: 31, title: 'v0.8 Desktop release checklist (Linux, Win11, macOS)', pinned: true, label: 'release', age: '6d' },
      { num: 47, title: 'Caret pixel offset on 125% fractional Wayland scale', pinned: false, label: 'wayland', age: '1d' },
      { num: 45, title: 'Plain-text paste shortcut inside raw fenced code block', pinned: false, label: 'editor', age: '4d' }
    ]
  };

  base.projects.yap.github = {
    repo: 'd3mina/yap',
    prs: [
      { num: 112, title: 'feat(upload): Tus resumable Range PATCH + 2MB chunks', state: 'open', ci: 'pass', plus: 248, minus: 41, age: '5h' },
      { num: 109, title: 'fix(ios): pin GIF bottom sheet above visualViewport', state: 'merged', age: '3d' },
      { num: 106, title: 'perf(cache): zero-RTT IndexedDB channel history hydration', state: 'merged', age: '5d' }
    ],
    issues: [
      { num: 88, title: 'Slow-3G latency budget (<50ms optimistic local echo)', pinned: true, label: 'perf', age: '18d' },
      { num: 114, title: 'Opus DTX bitrate step-down above 10% cellular loss', pinned: false, label: 'voice', age: '1d' },
      { num: 111, title: 'Raspberry Pi 5 arm64 container idle RAM ceiling', pinned: false, label: 'docker', age: '4d' }
    ]
  };

  base.projects.phonekeeb.github = {
    repo: 'd3mina/phonekeeb',
    prs: [
      { num: 27, title: 'feat(wheel): velocity-scaled center cancel hysteresis', state: 'open', ci: 'pass', plus: 74, minus: 19, age: '1d' },
      { num: 25, title: 'perf(lm): quantize Czech trigram weights to Uint16', state: 'merged', age: '3d' }
    ],
    issues: [
      { num: 12, title: 'Hit 45 WPM sustained on 50-phrase bilingual benchmark', pinned: true, label: 'goal', age: '21d' },
      { num: 28, title: 'Subtle haptic tick only on outer sector boundary cross', pinned: false, label: 'mobile', age: '2d' }
    ]
  };

  base.projects.skymusic.github = {
    repo: 'urza/skymusic',
    prs: [
      { num: 15, title: 'song(winter): 2-voice harp motif in split register lanes', state: 'open', ci: 'pass', plus: 138, minus: 12, age: '3d' },
      { num: 14, title: 'song(lanterns): ration A5/C6 peak & strict validation', state: 'merged', age: '19d' }
    ],
    issues: [
      { num: 9, title: 'Render sustain ring-time decay shading in skyrender', pinned: true, label: 'tooling', age: '24d' }
    ]
  };

  // 2. Enrich projects with AI Conversations pushed via agent API
  base.projects.vrtti.aiSessions = [
    {
      id: 'ai-vr-1',
      agent: 'Claude 4.6',
      source: 'agy',
      status: 'running', // 'running' | 'input' | 'done'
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
  ];

  base.projects.yap.aiSessions = [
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
  ];

  base.projects.attic.aiSessions = [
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
  ];

  base.projects.phonekeeb.aiSessions = [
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
      summary: 'Shrank gzipped bundle 4.1 MB → 2.18 MB with <0.08% top-3 drift.',
      turns: 24,
      age: '3d ago'
    }
  ];

  base.projects.relaybox.aiSessions = [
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
  ];

  // 3. Multi-picture inline Gallery card on non-code projects (Attic Studio & Sauna)
  base.projects.attic.gallery = {
    title: 'Site Photos & Material Checks',
    activeIdx: 0,
    photos: [
      { src: 'assets/attic-cover.jpg', label: 'Framing', caption: 'Reinforced south rafters & collar ties around skylight opening' },
      { src: 'assets/attic-skylight-detail.jpg', label: 'Flashing', caption: 'Velux 1160 × 1420 mm curb framing & apron flashing detail' },
      { src: 'assets/attic-insulation.jpg', label: '160mm Wool', caption: '160 mm acoustic mineral wool fitted between rafters + cross-battens' },
      { src: 'assets/attic-oak-samples.jpg', label: 'Oak Oil', caption: 'Daylight test: Natural Matte Oil (left) vs Smoked Oak (right)' },
      { src: 'assets/attic-subpanel.jpg', label: 'Subpanel', caption: 'Knee-wall 3-circuit subpanel rough-in + parallel CAT6A conduit' }
    ]
  };
  // Replace old single-thumbnail HTML card on Attic so the new inline Gallery + budget bar stay crisp
  base.projects.attic.cards = [
    base.projects.attic.cards[0],
    base.projects.attic.cards[1],
    {
      id: 'at-budget-clean',
      format: 'html',
      raw: `<div style="font-size:12px;">
  <div style="display:flex;justify-content:space-between;margin-bottom:4px;">
    <span>Budget: <strong>€3,420</strong> / €5,500</span>
    <span style="color:#A6ACB9;">62% · 1160×1420 mm</span>
  </div>
  <div style="height:5px;background:#22262A;border-radius:99px;overflow:hidden;">
    <div style="width:62%;height:100%;background:#F9AE58;"></div>
  </div>
</div>`
    }
  ];

  base.projects.sauna.gallery = {
    title: 'Site & Stove Reference',
    activeIdx: 0,
    photos: [
      { src: 'assets/sauna-cover.jpg', label: 'Cedar Frame', caption: '2.4m × 2.1m western red cedar framing & stove clearance' },
      { src: 'assets/attic-oak-samples.jpg', label: 'Bench Wood', caption: 'Thermo-alder vs clear aspen bench slat finish samples' },
      { src: 'assets/attic-insulation.jpg', label: 'Foil & Wool', caption: '75mm rockwool wall cavity before aluminum sauna vapour foil' }
    ]
  };

  // 4. Seed 3 historical Archived projects (2 Finished, 1 Cancelled) — zero active board clutter
  base.projects.nas = {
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
  };

  base.projects.tabtriage = {
    id: 'tabtriage',
    name: 'TabTriage Browser Add-on',
    accent: '#EC5F67',
    cover: TABTRIAGE_COVER,
    updated: 'Oct 2026',
    shelfNote: 'Killed early — native sidebar tabs were enough',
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
  };

  base.projects.espresso = {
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
        raw: `### Wrap-up notes\nBWT filtration cartridge under sink — replace next in **Aug 2027** (model \`Bestmax S\`).`
      }
    ]
  };

  return base;
}

export function loadV9State(storageKey = V9_STORAGE_KEY) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return buildDefaultV9State();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.projects) return buildDefaultV9State();
    return parsed;
  } catch {
    return buildDefaultV9State();
  }
}

export function saveV9State(st, storageKey = V9_STORAGE_KEY) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(st));
  } catch {}
}

export function resetV9State(storageKey = V9_STORAGE_KEY) {
  try {
    localStorage.removeItem(storageKey);
  } catch {}
  return buildDefaultV9State();
}

export function getActiveWorkspace(st) {
  return st.workspaces.find(w => w.id === st.activeWorkspaceId) || st.workspaces[0];
}

// Archived projects are strictly excluded from active workspace columns & shelf spines
// so they never consume board, workspace-pill, or shelf real estate.
export function getWorkspaceLists(st) {
  const ws = getActiveWorkspace(st);
  const shelvedSet = new Set(ws.shelvedIds || []);
  const allInWs = (ws.projectIds || [])
    .map(id => st.projects[id])
    .filter(p => p && !p.archive);
  const archivedProjects = Object.values(st.projects).filter(p => p && p.archive);
  return {
    ws,
    allInWs,
    openProjects: allInWs.filter(p => !shelvedSet.has(p.id)),
    shelvedProjects: allInWs.filter(p => shelvedSet.has(p.id)),
    archivedProjects
  };
}

export function archiveProject(st, projectId, status = 'finished', outcome = '') {
  const p = st.projects[projectId];
  if (!p) return;
  const fallbackOutcome = firstLinePreview(p) || p.shelfNote || (status === 'finished' ? 'Completed.' : 'Cancelled.');
  p.archive = {
    status, // 'finished' | 'cancelled'
    closedAt: 'Dec 2026',
    outcome: outcome.trim() || fallbackOutcome
  };
}

export function restoreArchivedProject(st, projectId) {
  const p = st.projects[projectId];
  if (!p) return;
  p.archive = null;
  const ws = getActiveWorkspace(st);
  if (!ws.projectIds.includes(projectId)) {
    ws.projectIds.unshift(projectId);
    ws.widths = ws.widths || {};
    ws.widths[projectId] = 350;
  }
  ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== projectId);
}

export const V9_ICONS = {
  archive: `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><rect x="1.8" y="2.5" width="12.4" height="3.2" rx="0.8"/><path d="M2.8 5.7v6.8a1 1 0 0 0 1 1h8.4a1 1 0 0 0 1-1V5.7"/><path d="M6.4 8.8h3.2"/></svg>`,
  pr: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="4" cy="3.8" r="1.8"/><circle cx="4" cy="12.2" r="1.8"/><circle cx="12" cy="12.2" r="1.8"/><path d="M4 5.6v4.8M12 10.4V7a3 3 0 0 0-3-3H7"/></svg>`,
  spark: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 1.8l1.6 4.2 4.2 1.6-4.2 1.6L8 13.4 6.4 9.2 2.2 7.6l4.2-1.6z"/></svg>`,
  pin: `<svg width="11" height="11" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M5.5 2.5h5l-.8 4.2 2.3 2.1v1.2H4V8.8l2.3-2.1z"/><path d="M8 10v4"/></svg>`,
  photo: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round"><rect x="1.8" y="2.8" width="12.4" height="10.4" rx="1.6"/><circle cx="5.5" cy="6.3" r="1.2"/><path d="M2.4 11.6l3.6-3.2 2.6 2.3 2.2-1.9 3 2.8"/></svg>`
};
