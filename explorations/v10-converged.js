// Round 10 Converged State & Unified Card Stack Engine (Prototype Z):
// - Every piece of project content is a first-class draggable card in `p.cards` (no special under-header git seam):
//   - Snippet cards: 'md' (with inline "+ Add todo…" on checklists), 'txt', 'html'
//   - 'commits': shows 3 latest commits + expand to 3 more (6 total)
//   - 'prs': shows all open PRs + expand last 3 merged PRs
//   - 'issues': shows pinned issues + last 3 open issues + expand if more open issues exist
//   - 'ai': Prototype W clickable AI Conversations feed pushed by agents
//   - 'gallery': Prototype X asymmetric Bento photo mosaic + full multi-photo Lightbox carousel
// - Unobtrusive Archive ('finished' | 'cancelled'): bottom of left Workspaces rail + Search ghost hits.

import {
  buildDefaultV9State,
  renderSnippet,
  renderCardBodyWithTodoAdd,
  renderPhoneTodosTrayHtml,
  appendTodoToMarkdown,
  addTodoToProject,
  toggleMarkdownCheckbox,
  archiveProject,
  restoreArchivedProject,
  getActiveWorkspace,
  getWorkspaceLists,
  escapeHtml,
  uid,
  MARIANA_ACCENTS,
  RESIZE_ICONS,
  SEARCH_SVG,
  ICONS,
  V9_ICONS,
  firstLinePreview,
  countOpenTodos as baseCountOpenTodos
} from './v9-shared.js';

// Specialty cards ('commits', 'prs', 'issues', 'ai', 'gallery') do not carry Markdown `raw` text,
// so guard `c.raw` safely when counting open "- [ ]" checkboxes across a project's unified card stack.
export function countOpenTodos(p) {
  return (p.cards || []).reduce((acc, c) => acc + ((c.raw || '').match(/^[-*]\s+\[ \]/gm) || []).length, 0);
}

export {
  renderSnippet,
  renderCardBodyWithTodoAdd,
  renderPhoneTodosTrayHtml,
  appendTodoToMarkdown,
  addTodoToProject,
  toggleMarkdownCheckbox,
  archiveProject,
  restoreArchivedProject,
  getActiveWorkspace,
  getWorkspaceLists,
  escapeHtml,
  uid,
  MARIANA_ACCENTS,
  RESIZE_ICONS,
  SEARCH_SVG,
  ICONS,
  V9_ICONS,
  firstLinePreview
};

export const V10_STORAGE_KEY = 'projectboard_v10_converged_z_v1';

export const V10_ICONS = {
  ...V9_ICONS,
  commit: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><circle cx="8" cy="8" r="2.6"/><path d="M1.5 8h3.9M10.6 8h3.9"/></svg>`,
  issue: `<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="8" cy="8" r="5.8"/><circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none"/></svg>`
};

export function buildDefaultV10State() {
  const base = buildDefaultV9State();
  delete base.gitMode;

  // Enrich commits (6 per active repo so "3 commits + expand to 3 more" is immediately testable),
  // PRs (open + 3 merged), and Issues (pinned + >3 open on vrtti/yap, <=3 open on phonekeeb/skymusic).
  base.projects.vrtti.git.commits = [
    { sha: 'e84c21a', msg: 'fix(sync): guard WAL checkpoint during multi-device push', age: '4h' },
    { sha: '91b0f4d', msg: 'feat(tauri): custom frameless drag region for Linux Wayland', age: '1d' },
    { sha: '7c3e109', msg: 'perf(boot): defer space-invite key parse until drawer opens', age: '2d' },
    { sha: '402a8f1', msg: 'docs(ste100): tighten sync conflict dialog copy', age: '4d' },
    { sha: '19d3c88', msg: 'fix(cm6): preserve selection anchor across external file reload', age: '5d' },
    { sha: '6b71e20', msg: 'chore(ci): cache Rust target dir on Linux AppImage runner', age: '7d' }
  ];
  base.projects.vrtti.github = {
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
      { num: 44, title: ' Remember per-note scroll offset across cold restart', pinned: false, label: 'ux', age: '4d' },
      { num: 40, title: 'Export single decrypted space folder as plain .zip', pinned: false, label: 'sync', age: '8d' },
      { num: 38, title: 'Optional vim j/k navigation in quick-switcher list', pinned: false, label: 'keys', age: '10d' }
    ]
  };

  base.projects.yap.git.commits = [
    { sha: 'c39d820', msg: 'feat(upload): Tus-style chunked Range PATCH endpoint', age: '1d' },
    { sha: '5f11a08', msg: 'fix(ios): keep GIF bottom-sheet above visualViewport keyboard', age: '3d' },
    { sha: '19ab44e', msg: 'perf(cache): hydrate last 80 channel messages from IndexedDB', age: '5d' },
    { sha: '08e7c12', msg: 'chore(docker): multi-arch buildx workflow for arm64', age: '6d' },
    { sha: 'b42e119', msg: 'feat(voice): Opus DTX silence suppression toggle', age: '8d' },
    { sha: '71ca093', msg: 'fix(outbox): dedupe optimistic message retry on reconnect', age: '9d' }
  ];
  base.projects.yap.github = {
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
  };

  base.projects.phonekeeb.git.commits = [
    { sha: 'b72e901', msg: 'perf(lm): quantize CS trigram weights to Uint16 table', age: '3d' },
    { sha: '64d10ca', msg: 'feat(game): add 50-phrase WPM progression benchmark', age: '4d' },
    { sha: '2a9f773', msg: 'fix(wheel): smooth SVG sector highlight on diagonal swipe', age: '7d' },
    { sha: '90c4e18', msg: 'feat(dict): merge top 45k Czech inflection forms', age: '9d' },
    { sha: '4f18a02', msg: 'perf(touch): coalesce pointermove trail samples at 120Hz', age: '11d' },
    { sha: '12b7d44', msg: 'docs(bench): record baseline thumb WPM curve', age: '14d' }
  ];
  base.projects.phonekeeb.github = {
    repo: 'd3mina/phonekeeb',
    prs: [
      { num: 27, title: 'feat(wheel): velocity-scaled center cancel hysteresis', state: 'open', ci: 'pass', plus: 74, minus: 19, age: '1d' },
      { num: 25, title: 'perf(lm): quantize Czech trigram weights to Uint16', state: 'merged', age: '3d' },
      { num: 23, title: 'feat(bench): 50-phrase bilingual WPM tracker', state: 'merged', age: '5d' },
      { num: 21, title: 'fix(svg): crisp sector ring geometry on 390px screens', state: 'merged', age: '8d' }
    ],
    // Note: 1 pinned + 2 open (<= 3 open), so no "expand more open" button appears here ("expand if more")
    issues: [
      { num: 12, title: 'Hit 45 WPM sustained on 50-phrase bilingual benchmark', pinned: true, label: 'goal', age: '21d' },
      { num: 28, title: 'Subtle haptic tick only on outer sector boundary cross', pinned: false, label: 'mobile', age: '2d' },
      { num: 26, title: 'Compare 6-sector vs 8-sector outer ring ergonomics', pinned: false, label: 'ux', age: '5d' }
    ]
  };

  base.projects.skymusic.git.commits = [
    { sha: '8d12f44', msg: 'song(lanterns): ration A5/C6 climax & pass skyvalidate --strict', age: '19d' },
    { sha: '3109b2c', msg: 'tools(skyrender): add --high-on-top 64-beat slice flag', age: '22d' },
    { sha: '7a50c19', msg: 'song(rain): split accompaniment into C4-G4 register lane', age: '26d' },
    { sha: '14e9b80', msg: 'tools(skyvalidate): flag same-key sustain ring overlaps', age: '30d' }
  ];

  // Convert specialty sections into first-class ordered cards inside `p.cards`
  // so Commits, PRs, Issues, AI Conversations, and Bento Gallery are all regular cards
  // with zero special under-header treatment and full drag/step reorderability.
  for (const p of Object.values(base.projects)) {
    if (p.archive) continue;
    const nextCards = [...(p.cards || [])];
    if (p.gallery?.photos?.length) {
      nextCards.push({ id: `${p.id}-card-gallery`, kind: 'gallery', raw: '' });
    }
    if (p.git?.commits?.length) {
      nextCards.push({ id: `${p.id}-card-commits`, kind: 'commits', raw: '' });
    }
    if (p.github?.prs?.length) {
      nextCards.push({ id: `${p.id}-card-prs`, kind: 'prs', raw: '' });
    }
    if (p.github?.issues?.length) {
      nextCards.push({ id: `${p.id}-card-issues`, kind: 'issues', raw: '' });
    }
    if (p.aiSessions?.length) {
      nextCards.push({ id: `${p.id}-card-ai`, kind: 'ai', raw: '' });
    }
    p.cards = nextCards;
  }

  return base;
}

export function loadV10State() {
  try {
    const raw = localStorage.getItem(V10_STORAGE_KEY);
    if (!raw) return buildDefaultV10State();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.projects) return buildDefaultV10State();
    return parsed;
  } catch {
    return buildDefaultV10State();
  }
}

export function saveV10State(st) {
  try {
    localStorage.setItem(V10_STORAGE_KEY, JSON.stringify(st));
  } catch {}
}

export function resetV10State() {
  try {
    localStorage.removeItem(V10_STORAGE_KEY);
  } catch {}
  return buildDefaultV10State();
}

// 1. COMMITS CARD: 3 commits + expand to 3 more (6 total), no special header treatment
export function renderCommitsCardBodyHtml(p, isExpanded) {
  const g = p.git;
  if (!g?.commits?.length) return '';
  const shown = isExpanded ? g.commits.slice(0, 6) : g.commits.slice(0, 3);
  const extraCount = Math.min(3, Math.max(0, g.commits.length - 3));

  return `
    <ul class="commit-list">
      ${shown.map(cm => `
        <li class="commit-row">
          <i class="commit-node"></i>
          <div class="commit-main">
            <span class="commit-msg" title="${escapeHtml(cm.msg)}"><span class="gd-sha">${escapeHtml(cm.sha)}</span> ${escapeHtml(cm.msg)}</span>
            <span class="commit-age">${escapeHtml(cm.age)}</span>
          </div>
        </li>
      `).join('')}
    </ul>
    ${extraCount > 0 ? `
      <button class="card-expand-btn" type="button" data-toggle-card-more="${p.id}|commits">
        ${isExpanded ? '▴ Show 3 commits' : `▾ +${extraCount} more commit${extraCount > 1 ? 's' : ''}`}
      </button>
    ` : ''}
  `;
}

// 2. PULL REQUESTS CARD: Open PRs + expand last 3 merged
export function renderPrsCardBodyHtml(p, isExpanded) {
  const gh = p.github;
  if (!gh?.prs?.length) return '';
  const openPrs = gh.prs.filter(pr => pr.state !== 'merged');
  const mergedPrs = gh.prs.filter(pr => pr.state === 'merged').slice(0, 3);

  return `
    <div class="gh-stack">
      ${openPrs.length === 0
        ? `<div class="gh-empty-note">No open pull requests</div>`
        : openPrs.map(pr => `
          <div class="gh-line">
            <span class="gh-pill ${pr.state === 'draft' ? 'pr-draft' : 'pr-open'}">#${pr.num}</span>
            <span class="gh-line-title" title="${escapeHtml(pr.title)}">${escapeHtml(pr.title)}</span>
            <span class="gh-line-stat">
              <span class="gh-diff-plus">+${pr.plus}</span> <span class="gh-diff-minus">−${pr.minus}</span>
              ${pr.ci === 'pass' ? ' · <span style="color:var(--st-green);">✓</span>' : ''}
            </span>
          </div>
        `).join('')}

      ${isExpanded ? mergedPrs.map(pr => `
        <div class="gh-line is-merged">
          <span class="gh-pill pr-merged">✓ #${pr.num}</span>
          <span class="gh-line-title" title="${escapeHtml(pr.title)}">${escapeHtml(pr.title)}</span>
          <span class="gh-line-stat">merged ${escapeHtml(pr.age)}</span>
        </div>
      `).join('') : ''}

      ${mergedPrs.length > 0 ? `
        <button class="card-expand-btn" type="button" data-toggle-card-more="${p.id}|prs">
          ${isExpanded ? '▴ Hide merged' : `▾ Last ${mergedPrs.length} merged`}
        </button>
      ` : ''}
    </div>
  `;
}

// 3. ISSUES CARD: Pinned + last 3 open + expand if more open exist
export function renderIssuesCardBodyHtml(p, isExpanded) {
  const gh = p.github;
  if (!gh?.issues?.length) return '';
  const pinned = gh.issues.filter(is => is.pinned);
  const openUnpinned = gh.issues.filter(is => !is.pinned);
  const visibleOpen = isExpanded ? openUnpinned : openUnpinned.slice(0, 3);
  const moreOpenCount = Math.max(0, openUnpinned.length - 3);

  return `
    <div class="gh-stack">
      ${pinned.map(is => `
        <div class="gh-line">
          <span class="gh-pill iss-pin">${V10_ICONS.pin}#${is.num}</span>
          <span class="gh-line-title" title="${escapeHtml(is.title)}">${escapeHtml(is.title)}</span>
          <span class="gh-line-stat">${escapeHtml(is.label)}</span>
        </div>
      `).join('')}

      ${visibleOpen.map(is => `
        <div class="gh-line">
          <span class="gh-pill iss-open">#${is.num}</span>
          <span class="gh-line-title" title="${escapeHtml(is.title)}">${escapeHtml(is.title)}</span>
          <span class="gh-line-stat">${escapeHtml(is.age)}</span>
        </div>
      `).join('')}

      ${moreOpenCount > 0 ? `
        <button class="card-expand-btn" type="button" data-toggle-card-more="${p.id}|issues">
          ${isExpanded ? '▴ Show fewer open' : `▾ +${moreOpenCount} more open`}
        </button>
      ` : ''}
    </div>
  `;
}

// 4. AI CONVERSATIONS CARD (from Prototype W): clickable list of last X pushed sessions
export function renderAiConversationsBodyHtml(p, expandedAiIds) {
  const list = p.aiSessions;
  if (!list?.length) return '';
  return `
    <div class="gh-stack" style="gap:5px;">
      ${list.map(s => `
        <div class="ai-row ${expandedAiIds.has(s.id) ? 'open' : ''}">
          <button class="ai-row-btn" type="button" data-toggle-ai="${s.id}">
            <i class="ai-dot ${s.status}" title="${escapeHtml(s.status)}"></i>
            <span class="ai-row-title">${escapeHtml(s.title)}</span>
            <span class="ai-row-meta">${escapeHtml(s.source)} · ${escapeHtml(s.age)}</span>
          </button>
          <div class="ai-row-detail">
            <div>${escapeHtml(s.summary)}</div>
            <div class="ai-detail-foot">
              <span>${escapeHtml(s.agent)} · ${s.turns} turns</span>
              <span class="ai-jump-pill">↗ Open session</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// 5. BENTO GALLERY CARD (from Prototype X): asymmetric 4-tile mosaic + Lightbox carousel
export function renderBentoGalleryBodyHtml(p) {
  const gal = p.gallery;
  if (!gal?.photos?.length) return '';
  const photos = gal.photos;
  const [p0, p1, p2, p3] = photos;
  const hiddenMore = Math.max(0, photos.length - 4);

  return `
    <div class="gal-bento">
      <div class="gal-bento-cell main" data-open-gallery="${p.id}|0" title="${escapeHtml(p0.caption)}">
        <img src="${escapeHtml(p0.src)}" alt="${escapeHtml(p0.label)}">
        <span class="gal-bento-tag">${escapeHtml(p0.label)}</span>
      </div>
      ${p1 ? `
        <div class="gal-bento-cell" data-open-gallery="${p.id}|1" title="${escapeHtml(p1.caption)}">
          <img src="${escapeHtml(p1.src)}" alt="${escapeHtml(p1.label)}">
          <span class="gal-bento-tag">${escapeHtml(p1.label)}</span>
        </div>
      ` : ''}
      <div class="gal-bento-subgrid" style="${p3 ? '' : 'grid-template-columns:1fr;'}">
        ${p2 ? `
          <div class="gal-bento-cell" data-open-gallery="${p.id}|2" title="${escapeHtml(p2.caption)}">
            <img src="${escapeHtml(p2.src)}" alt="${escapeHtml(p2.label)}">
          </div>
        ` : ''}
        ${p3 ? `
          <div class="gal-bento-cell" data-open-gallery="${p.id}|3" title="${escapeHtml(p3.caption)}">
            <img src="${escapeHtml(p3.src)}" alt="${escapeHtml(p3.label)}">
            ${hiddenMore > 0 ? `<div class="gal-bento-more">+${hiddenMore}</div>` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}
