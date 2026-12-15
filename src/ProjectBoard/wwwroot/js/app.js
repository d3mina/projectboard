// Main live controller for ProjectBoard (desktop 3-zone shell + phone <= 768px shell).

import { THEMES, PROJECT_ACCENTS, RESIZE_ICONS, ICONS } from './constants.js';
import {
  THEME_STORAGE_KEY, LOCAL_PATHS_STORAGE_KEY,
  resolveThemeId, loadTheme, saveTheme,
  loadUiPrefs, saveUiPrefs,
  loadLocalPaths, saveLocalPaths,
  loadCachedBoard, saveCachedBoard, clearCachedBoard
} from './cache.js';
import { api, setUnauthorizedHandler } from './api.js';
import {
  sanitizeSlug, formatRelativeAge,
  createEmptySnapshot, normalizeSnapshot,
  getActiveWorkspace, getWorkspaceLists,
  getColWidth, setColWidth, getPrimaryTextCard,
  firstLinePreview, countOpenTodos,
  toggleCheckboxLine, appendTodoLine,
  projectMatches, serializeCardsForPatch
} from './state.js';
import {
  escapeHtml, renderTextContent, renderPhoneTodosTrayHtml,
  renderSearchGhostHtml, renderUnifiedCardStackHtml
} from './render.js';

let board = createEmptySnapshot();
let uiPrefs = loadUiPrefs();
let localPaths = loadLocalPaths();
let activeTheme = loadTheme();

let authRequired = false;
let isAuthenticated = false;

let themeDdOpen = false;
let editingKey = null;
let searchQuery = '';
let searchExpanded = false;
let ddOpen = false;
let popMode = null;
let openMorePid = null;
let projModal = null;
let copiedFolderPid = null;
let copiedFolderTimer = null;
let draggedColId = null;
let draggedCard = null;
let photoUploadTargetSlug = null;

const expandedMoreSet = new Set();
const expandedAiIds = new Set();
const refreshingGithubSlugs = new Set();

let archModalOpen = false;
let archFilter = 'all';
const archPeekIds = new Set();
const archPeekCache = new Map();

let galLb = null;

// Phone view state
const todosOpenIds = new Set();
let soloProjectId = null;
let savedScrollY = 0;
let mobSearchOpen = false;
let mobQuery = '';
let sheetMode = null;

let toastTimer = null;

// DOM references
const syncPillEl = document.getElementById('syncPill');
const btnLogoutEl = document.getElementById('btnLogout');
const btnRefreshBoardEl = document.getElementById('btnRefreshBoard');
const themeDdBtnEl = document.getElementById('themeDdBtn');
const themeDdMenuEl = document.getElementById('themeDdMenu');
const wsRailEl = document.getElementById('wsRail');
const wsPopoverEl = document.getElementById('wsPopover');
const minimapRowEl = document.getElementById('minimapRow');
const resizeDdBtn = document.getElementById('resizeDdBtn');
const resizeDdMenu = document.getElementById('resizeDdMenu');
const minimapTrackEl = document.getElementById('minimapTrack');
const minimapSegsEl = document.getElementById('minimapSegs');
const minimapLensEl = document.getElementById('minimapLens');
const mmHeightResizerEl = document.getElementById('mmHeightResizer');
const searchBoxEl = document.getElementById('searchBox');
const searchBtnEl = document.getElementById('searchBtn');
const searchFieldEl = document.getElementById('searchField');
const centerNoticeEl = document.getElementById('centerNotice');
const scrollerEl = document.getElementById('rowScroller');
const rowEl = document.getElementById('singleRow');
const shelfEl = document.getElementById('shelf');

const mobShellEl = document.getElementById('mobShell');
const mobBarEl = document.getElementById('mobBar');
const sheetBackdropEl = document.getElementById('mobSheetBackdrop');
const sheetEl = document.getElementById('mobSheet');

const archBackdropEl = document.getElementById('archModalBackdrop');
const projModalBackdropEl = document.getElementById('projModalBackdrop');
const galLightboxEl = document.getElementById('galLightbox');
const singleLightboxEl = document.getElementById('lightbox');
const singleLightboxImgEl = document.getElementById('lightboxImg');
const authGateEl = document.getElementById('authGate');
const authLoginFormEl = document.getElementById('authLoginForm');
const authTokenInputEl = document.getElementById('authTokenInput');
const authErrorEl = document.getElementById('authError');
const photoUploadInputEl = document.getElementById('photoUploadInput');
const toastEl = document.getElementById('pbToast');

resizeDdBtn.innerHTML = `${RESIZE_ICONS.equal}<span>▾</span>`;
resizeDdMenu.innerHTML = `
  <button class="resize-dd-item" type="button" data-dd-variant="fit">${RESIZE_ICONS.fit} Fit to Screen</button>
  <button class="resize-dd-item" type="button" data-dd-variant="equal">${RESIZE_ICONS.equal} Equalize (340px)</button>
  <button class="resize-dd-item" type="button" data-dd-variant="compact">${RESIZE_ICONS.compact} Compact (235px)</button>
  <button class="resize-dd-item" type="button" data-dd-variant="wide">${RESIZE_ICONS.wide} Wide (445px)</button>
`;
searchBtnEl.innerHTML = ICONS.search;

function showToast(msg, { isError = false } = {}) {
  if (!toastEl) return;
  toastEl.textContent = msg;
  toastEl.classList.toggle('is-error', isError);
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), isError ? 3400 : 2100);
}

function setSyncStatus(text = '', mode = '') {
  if (!syncPillEl) return;
  syncPillEl.textContent = text;
  syncPillEl.classList.toggle('is-busy', mode === 'busy');
  syncPillEl.classList.toggle('is-error', mode === 'error');
}

function setAuthGateOpen(open, errorMsg = '') {
  authGateEl?.classList.toggle('open', open);
  if (authErrorEl) {
    authErrorEl.textContent = errorMsg;
    authErrorEl.classList.toggle('is-visible', Boolean(errorMsg));
  }
  if (open) {
    setTimeout(() => authTokenInputEl?.focus(), 30);
  }
}

setUnauthorizedHandler(() => {
  isAuthenticated = false;
  authRequired = true;
  clearCachedBoard();
  setAuthGateOpen(true, 'Session expired. Enter your token again.');
});

// --- Theme switching ---

function renderThemeSwatchesHtml(swatches) {
  return `
    <span class="theme-swatches" aria-hidden="true">
      ${swatches.map(hex => `<span class="theme-swatch" style="background:${hex};"></span>`).join('')}
    </span>
  `;
}

function getThemeMeta(themeId) {
  return THEMES.find(t => t.id === themeId) || THEMES[0];
}

function renderThemeSwitcher() {
  if (!themeDdBtnEl || !themeDdMenuEl) return;
  const cur = getThemeMeta(activeTheme);
  themeDdBtnEl.innerHTML = `${renderThemeSwatchesHtml(cur.swatches)}<span>${escapeHtml(cur.name)}</span><span>▾</span>`;
  themeDdBtnEl.setAttribute('aria-expanded', String(themeDdOpen));
  themeDdMenuEl.classList.toggle('open', themeDdOpen);
  const darkThemes = THEMES.filter(t => t.group === 'dark');
  const lightThemes = THEMES.filter(t => t.group === 'light');
  const itemHtml = t => `
    <button class="theme-dd-item ${t.id === activeTheme ? 'is-active' : ''}" type="button" role="menuitemradio" aria-checked="${t.id === activeTheme}" data-pick-theme="${t.id}">
      <span class="theme-dd-label">
        <span class="theme-dd-name">${escapeHtml(t.name)}</span>
        <span class="theme-dd-sub">${escapeHtml(t.sub)}</span>
      </span>
      ${renderThemeSwatchesHtml(t.swatches)}
    </button>
  `;
  themeDdMenuEl.innerHTML = `
    <div class="theme-dd-group">Dark</div>
    ${darkThemes.map(itemHtml).join('')}
    <div class="theme-dd-group">Light &amp; Paper</div>
    ${lightThemes.map(itemHtml).join('')}
  `;
}

function applyTheme(themeId, { persist = true } = {}) {
  activeTheme = resolveThemeId(themeId);
  document.documentElement.dataset.theme = activeTheme;
  if (persist) saveTheme(activeTheme);
  renderThemeSwitcher();
}

window.addEventListener('storage', ev => {
  if (ev.key === THEME_STORAGE_KEY && ev.newValue) {
    applyTheme(ev.newValue, { persist: false });
    if (sheetMode === 'ws' || sheetMode === 'theme') renderMobile();
  } else if (ev.key === LOCAL_PATHS_STORAGE_KEY) {
    localPaths = loadLocalPaths();
    render();
  }
});

applyTheme(activeTheme, { persist: false });

// --- Live board sync ---

async function refreshBoardFromServer({ silent = false } = {}) {
  if (!silent) setSyncStatus('Syncing...', 'busy');
  try {
    const raw = await api.getBoard();
    board = normalizeSnapshot(raw);
    if (!board.workspaces.some(w => w.id === uiPrefs.activeWorkspaceId) && board.workspaces.length) {
      uiPrefs.activeWorkspaceId = board.workspaces[0].id;
      saveUiPrefs(uiPrefs);
    }
    await saveCachedBoard(board);
    setSyncStatus('');
    render();
  } catch (err) {
    if (err.status !== 401) {
      setSyncStatus('Offline (cached)', 'error');
      if (!silent) showToast(err.message || 'Could not reach server.', { isError: true });
    }
  }
}

function applyProjectUpdate(updatedProj) {
  if (!updatedProj?.slug) return;
  board.projects[updatedProj.slug] = updatedProj;
  saveCachedBoard(board);
}

// --- Minimap & search ---

function applyMinimapHeight(h) {
  const clamped = Math.max(26, Math.min(130, Math.round(h)));
  document.documentElement.style.setProperty('--mm-track-h', `${clamped}px`);
  return clamped;
}

function syncLens() {
  const total = Math.max(1, scrollerEl.scrollWidth);
  const view = scrollerEl.clientWidth;
  minimapLensEl.style.left = `${((scrollerEl.scrollLeft / total) * 100).toFixed(2)}%`;
  minimapLensEl.style.width = `${Math.min(100, (view / total) * 100).toFixed(2)}%`;
}

function setSearchOpen(open) {
  searchExpanded = open || searchQuery.trim().length > 0;
  searchBoxEl.classList.toggle('is-expanded', searchExpanded);
  if (open) setTimeout(() => searchFieldEl.focus(), 20);
}

// --- Archive modal ---

function renderArchiveModal(archivedProjects) {
  archBackdropEl.classList.toggle('open', archModalOpen);
  if (!archModalOpen) {
    archBackdropEl.innerHTML = '';
    return;
  }
  const finCount = archivedProjects.filter(p => p.archive?.state === 'finished').length;
  const canCount = archivedProjects.filter(p => p.archive?.state === 'cancelled').length;
  const filtered = archivedProjects.filter(p => archFilter === 'all' || p.archive?.state === archFilter);

  archBackdropEl.innerHTML = `
    <div class="arch-modal" role="dialog" aria-label="Project Archive">
      <div class="arch-modal-head">
        <div class="arch-modal-title">
          <span class="arch-modal-title-icon">${ICONS.archive}</span>
          <strong>Project Archive</strong>
          <span class="arch-modal-sub">Finished &amp; Cancelled</span>
        </div>
        <div class="arch-modal-controls">
          <div class="arch-filters">
            <button class="arch-filter-btn ${archFilter === 'all' ? 'active' : ''}" type="button" data-arch-filter="all">All (${archivedProjects.length})</button>
            <button class="arch-filter-btn ${archFilter === 'finished' ? 'active' : ''}" type="button" data-arch-filter="finished">✓ Finished (${finCount})</button>
            <button class="arch-filter-btn ${archFilter === 'cancelled' ? 'active' : ''}" type="button" data-arch-filter="cancelled">✕ Cancelled (${canCount})</button>
          </div>
          <button class="tool-ico" type="button" data-close-arch-modal aria-label="Close Archive">✕</button>
        </div>
      </div>
      <div class="arch-modal-body">
        ${filtered.length === 0
          ? `<div class="arch-empty">No ${archFilter === 'all' ? '' : archFilter + ' '}archived projects.</div>`
          : filtered.map(p => {
              const st = p.archive?.state || 'finished';
              const peek = archPeekIds.has(p.slug);
              const peekData = archPeekCache.get(p.slug);
              const fileCards = (peekData?.cards || []).filter(c => c.type === 'file');
              return `
                <div class="arch-item ${peek ? 'peek-open' : ''}">
                  <div class="arch-item-main">
                    ${p.coverUrl ? `<img class="arch-thumb" src="${escapeHtml(p.coverUrl)}" alt="">` : '<span class="arch-thumb spine-thumb-empty"></span>'}
                    <div class="arch-info">
                      <div class="arch-title-row">
                        <span class="arch-name">${escapeHtml(p.title)}</span>
                        <span class="arch-badge ${st}">${st === 'finished' ? '✓ Finished' : '✕ Cancelled'}</span>
                        <span class="arch-date">${escapeHtml(p.archive?.closedAt || '')}</span>
                      </div>
                      <div class="arch-outcome">${escapeHtml(p.archive?.summary || '')}</div>
                    </div>
                    <div class="arch-actions">
                      <button class="st-btn" type="button" data-arch-peek="${escapeHtml(p.slug)}">${peek ? 'Hide' : 'Peek'}</button>
                      <button class="st-btn" type="button" data-arch-restore="${escapeHtml(p.slug)}" title="Restore project onto active board">↩ Restore</button>
                    </div>
                  </div>
                  <div class="arch-peek-cards">
                    ${peek && !peekData
                      ? `<div class="arch-empty">Loading snapshot...</div>`
                      : fileCards.length === 0
                        ? `<div class="arch-empty">No text notes saved.</div>`
                        : fileCards.map(c => `<div class="snip-card">${renderTextContent(c, p.slug)}</div>`).join('')}
                  </div>
                </div>
              `;
            }).join('')}
      </div>
    </div>
  `;
}

// --- Gallery lightbox ---

function renderGalleryLightbox() {
  const p = galLb ? board.projects[galLb.slug] : null;
  const photos = p?.photos || [];
  if (!galLb || !photos.length) {
    galLightboxEl.classList.remove('open');
    galLightboxEl.innerHTML = '';
    return;
  }
  const idx = ((galLb.idx % photos.length) + photos.length) % photos.length;
  galLb.idx = idx;
  const cur = photos[idx];

  galLightboxEl.classList.add('open');
  galLightboxEl.innerHTML = `
    <div class="gal-lb-bar">
      <span>${escapeHtml(p.title)} · ${idx + 1} / ${photos.length}</span>
      <div class="gal-lb-actions">
        <button class="st-btn can-btn" type="button" data-delete-gal-photo="${escapeHtml(p.slug)}|${escapeHtml(cur.filename)}">Delete</button>
        <button class="st-btn" type="button" data-close-gal-lb>✕ Close</button>
      </div>
    </div>
    <div class="gal-lb-stage">
      <button class="gal-lb-nav" type="button" data-step-gal-lb="-1" aria-label="Previous photo">‹</button>
      <img class="gal-lb-img" src="${escapeHtml(cur.url)}" alt="${escapeHtml(cur.label)}">
      <button class="gal-lb-nav" type="button" data-step-gal-lb="1" aria-label="Next photo">›</button>
    </div>
    <div class="gal-lb-caption"><strong>${escapeHtml(cur.label)}</strong>${cur.caption && cur.caption !== cur.label ? `: ${escapeHtml(cur.caption)}` : ''}</div>
    <div class="gal-lb-thumbs">
      ${photos.map((ph, i) => `
        <img class="gal-lb-thumb ${i === idx ? 'active' : ''}" src="${escapeHtml(ph.url)}" alt="${escapeHtml(ph.label)}" data-jump-gal-lb="${i}">
      `).join('')}
    </div>
  `;
}

// --- Left Workspaces Rail & Popover ---

function renderWorkspacesRail(archivedProjects) {
  const activeWs = getActiveWorkspace(board, uiPrefs);
  wsRailEl.innerHTML = `
    ${board.workspaces.map((w, i) => {
      const liveCount = (w.projects || []).filter(slug => board.projects[slug] && !board.projects[slug].archive).length;
      return `
        <div class="ws-item ${w.id === activeWs?.id ? 'active' : ''}" data-ws-drop="${escapeHtml(w.id)}">
          <span class="ws-pill" style="--ws-accent:${escapeHtml(w.accent)}"></span>
          <button class="ws-btn" type="button" style="--ws-accent:${escapeHtml(w.accent)}" data-switch-ws="${escapeHtml(w.id)}"
                  title="${escapeHtml(w.name)} (${liveCount} active projects) · Alt+${i + 1}">
            <span>${escapeHtml(w.short)}</span>
            <span class="ws-count-dot">${liveCount}</span>
          </button>
        </div>
      `;
    }).join('')}
    <div class="ws-sep"></div>
    <button class="ws-util-btn" type="button" data-ws-manage title="Manage projects in ${escapeHtml(activeWs?.name || '')}">⊞</button>
    <button class="ws-util-btn" type="button" data-ws-new title="New Workspace">＋</button>
    <div class="ws-arch-spacer"></div>
    <button class="ws-arch-btn" type="button" data-open-archive-modal title="Archive (${archivedProjects.length} finished or cancelled projects)">
      ${ICONS.archive}
      <span>${archivedProjects.length}</span>
    </button>
  `;

  wsRailEl.querySelectorAll('[data-ws-drop]').forEach(item => {
    const wsId = item.dataset.wsDrop;
    item.addEventListener('dragover', e => {
      if (!draggedColId) return;
      e.preventDefault();
      item.classList.add('drag-target');
    });
    item.addEventListener('dragleave', () => item.classList.remove('drag-target'));
    item.addEventListener('drop', async e => {
      item.classList.remove('drag-target');
      if (!draggedColId) return;
      e.preventDefault();
      const slug = draggedColId;
      const targetWs = board.workspaces.find(w => w.id === wsId);
      if (targetWs && !targetWs.projects.includes(slug)) {
        targetWs.projects.push(slug);
        render();
        try {
          await api.patchWorkspace(wsId, { projects: targetWs.projects });
          saveCachedBoard(board);
          showToast(`Added to ${targetWs.name}`);
        } catch (err) {
          showToast(err.message, { isError: true });
          refreshBoardFromServer({ silent: true });
        }
      }
    });
  });
}

function renderWorkspacePopover() {
  const ws = getActiveWorkspace(board, uiPrefs);
  wsPopoverEl.classList.toggle('open', Boolean(popMode));
  if (!popMode || !ws) {
    wsPopoverEl.innerHTML = '';
    return;
  }

  if (popMode === 'manage') {
    const liveProjects = Object.values(board.projects).filter(p => !p.archive);
    const canDeleteWs = board.workspaces.length > 1 && !ws.autoIncludeNew;
    wsPopoverEl.innerHTML = `
      <div class="ws-pop-title">
        <span>${escapeHtml(ws.name)} · Projects</span>
        <button class="tool-ico" type="button" data-close-pop>✕</button>
      </div>
      <div class="ws-proj-checks">
        ${liveProjects.length === 0
          ? `<div class="mid-todos-empty">No projects yet.</div>`
          : liveProjects.map(p => `
            <label class="ws-chk-row">
              <input type="checkbox" ${ws.projects.includes(p.slug) ? 'checked' : ''} data-ws-toggle-proj="${escapeHtml(p.slug)}">
              <span class="ws-chk-dot" style="background:${escapeHtml(p.accent)}"></span>
              <span>${escapeHtml(p.title)}</span>
            </label>
          `).join('')}
      </div>
      <div class="ws-pop-foot">
        <button class="st-btn" type="button" data-open-new-project>+ New Project</button>
        ${canDeleteWs ? `<button class="st-btn ws-del-btn" type="button" data-delete-ws="${escapeHtml(ws.id)}">Delete</button>` : ''}
        <button class="st-btn is-active" type="button" data-close-pop>Done</button>
      </div>
    `;
  } else {
    wsPopoverEl.innerHTML = `
      <div class="ws-pop-title">
        <span>New Workspace</span>
        <button class="tool-ico" type="button" data-close-pop>✕</button>
      </div>
      <input id="newWsName" class="field-input" type="text" placeholder="Name (e.g. Software)">
      <input id="newWsShort" class="field-input" type="text" maxlength="5" placeholder="Short label (e.g. DEV)">
      <div class="ws-pop-actions">
        <button class="st-btn" type="button" data-close-pop>Cancel</button>
        <button class="st-btn is-active" type="button" data-create-ws-confirm>Create</button>
      </div>
    `;
    setTimeout(() => document.getElementById('newWsName')?.focus(), 20);
  }
}

// --- Minimap & Shelf ---

function renderMinimap() {
  const { ws, openProjects } = getWorkspaceLists(board, uiPrefs);
  const term = searchQuery.trim().toLowerCase();
  const totalW = openProjects.reduce((s, p) => s + getColWidth(uiPrefs, ws.id, p.slug) + 14, 0) || 1;

  minimapSegsEl.innerHTML = openProjects.map(p => {
    const w = getColWidth(uiPrefs, ws.id, p.slug) + 14;
    const pct = (w / totalW) * 100;
    const hit = term.length > 0 && projectMatches(p, term);
    return `
      <div class="mm-seg ${hit ? 'mm-hit' : ''}" style="--accent:${escapeHtml(p.accent)}; width:${pct.toFixed(3)}%;" data-mm-jump="${escapeHtml(p.slug)}" title="${escapeHtml(p.title)}">
        <i class="mm-dot"></i>
        <span class="mm-name">${escapeHtml(p.title)}</span>
      </div>
    `;
  }).join('');
  requestAnimationFrame(syncLens);
}

function renderShelf(shelvedProjects) {
  shelfEl.classList.toggle('is-wide', Boolean(uiPrefs.shelfWide));
  shelfEl.innerHTML = `
    <div class="shelf-top">
      <span class="shelf-heading">Shelf (${shelvedProjects.length})</span>
      <button class="shelf-width-btn" type="button" data-toggle-shelf-width title="${uiPrefs.shelfWide ? 'Narrow Shelf' : 'Widen Shelf'}">
        ${uiPrefs.shelfWide ? '⇥' : '⇤'}
      </button>
    </div>
    <div class="shelf-spines">
      ${shelvedProjects.length === 0 ? `<span class="shelf-empty-v">Empty</span>` : shelvedProjects.map(p => `
        <button class="spine-btn" type="button" style="--accent:${escapeHtml(p.accent)}" data-open-proj="${escapeHtml(p.slug)}" title="Open ${escapeHtml(p.title)}">
          ${p.coverUrl ? `<img class="spine-thumb" src="${escapeHtml(p.coverUrl)}" alt="">` : '<span class="spine-thumb spine-thumb-empty"></span>'}
          <span class="spine-text">${escapeHtml(p.title)}</span>
        </button>
      `).join('')}
    </div>
    <div class="shelf-wide-list">
      <div class="shelf-hint">Click <strong>← Open</strong> (or click any narrow spine) to bring a project onto the board.</div>
      ${shelvedProjects.map(p => `
        <div class="shelf-card" draggable="true" data-shelf-drag="${escapeHtml(p.slug)}" style="--accent:${escapeHtml(p.accent)}">
          ${p.coverUrl ? `<img class="shelf-card-thumb" src="${escapeHtml(p.coverUrl)}" alt="">` : '<span class="shelf-card-thumb spine-thumb-empty"></span>'}
          <div class="shelf-card-body">
            <div class="shelf-card-top">
              <span class="shelf-card-name">${escapeHtml(p.title)}</span>
              <button class="col-hdr-btn" type="button" data-open-proj="${escapeHtml(p.slug)}">← Open</button>
            </div>
            <div class="shelf-card-note">${escapeHtml(p.shelfNote || '')}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

// --- Project Menu, Local Folder & Modals ---

function renderProjectMoreMenuItemsHtml(p, { isMobile = false } = {}) {
  const hasLocal = Boolean(localPaths[p.slug]?.path);
  return `
    <button class="col-more-item" type="button" data-open-proj-settings="${escapeHtml(p.slug)}">
      ${ICONS.settings}
      <span>Project settings...</span>
    </button>
    <button class="col-more-item" type="button" data-add-photos="${escapeHtml(p.slug)}">
      ${ICONS.photo}
      <span>Add photos...</span>
    </button>
    ${p.github ? `
      <button class="col-more-item" type="button" data-refresh-gh="${escapeHtml(p.slug)}">
        ${ICONS.refresh}
        <span>Refresh GitHub</span>
      </button>
    ` : ''}
    ${!isMobile ? `
      <button class="col-more-item desktop-only" type="button" data-open-local-folder="${escapeHtml(p.slug)}">
        ${ICONS.folder}
        <span>Local folder...</span>
        ${hasLocal ? '<span class="col-more-meta">● set</span>' : ''}
      </button>
    ` : ''}
    <div class="col-more-sep"></div>
    <button class="col-more-item fin" type="button" data-open-archive-confirm="${escapeHtml(p.slug)}|finished">✓ Archive as Finished...</button>
    <button class="col-more-item can" type="button" data-open-archive-confirm="${escapeHtml(p.slug)}|cancelled">✕ Archive as Cancelled...</button>
  `;
}

function formatLocalFolderTooltip(entry) {
  if (!entry?.path) return '';
  if (entry.action === 'vscode') return `Open ${entry.path} in VS Code`;
  if (entry.action === 'custom' && entry.customUri) return `Open ${entry.path}`;
  if (entry.action === 'copy-cd') return `Copy cd "${entry.path}"`;
  return `Copy local path: ${entry.path}`;
}

function copyTextWithFallback(text) {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => {});
    return;
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); } catch {}
  ta.remove();
}

function toEditorUriPath(rawPath) {
  const normalized = String(rawPath || '').trim().replace(/\\/g, '/');
  return normalized.startsWith('/') ? normalized : `/${normalized}`;
}

function triggerLocalFolderShortcut(slug) {
  const entry = localPaths[slug];
  if (!entry?.path) return;

  if (entry.action === 'vscode') {
    window.location.href = `vscode://file${encodeURI(toEditorUriPath(entry.path))}`;
    return;
  }
  if (entry.action === 'custom' && entry.customUri) {
    const uri = entry.customUri.includes('{path}')
      ? entry.customUri.replaceAll('{path}', encodeURI(toEditorUriPath(entry.path)))
      : entry.customUri;
    window.location.href = uri;
    return;
  }

  const clip = entry.action === 'copy-cd' ? `cd "${entry.path}"` : entry.path;
  copyTextWithFallback(clip);
  copiedFolderPid = slug;
  clearTimeout(copiedFolderTimer);
  render();
  copiedFolderTimer = setTimeout(() => {
    copiedFolderPid = null;
    render();
  }, 1300);
}

function openNewProjectModal() {
  popMode = null;
  openMorePid = null;
  sheetMode = null;
  const ws = getActiveWorkspace(board, uiPrefs);
  const defaultWs = new Set(board.workspaces.filter(w => w.autoIncludeNew).map(w => w.id));
  if (ws) defaultWs.add(ws.id);
  const nextAccent = PROJECT_ACCENTS[Object.keys(board.projects).length % PROJECT_ACCENTS.length].hex;
  projModal = {
    mode: 'create',
    error: '',
    slugTouched: false,
    draft: {
      title: '',
      slug: '',
      accent: nextAccent,
      github: '',
      shelfNote: '',
      initialNotes: '',
      workspaceIds: [...defaultWs]
    }
  };
  render();
  setTimeout(() => document.getElementById('newProjTitleInp')?.focus(), 25);
}

function openProjectSettingsModal(slug) {
  const p = board.projects[slug];
  if (!p) return;
  openMorePid = null;
  projModal = {
    mode: 'settings',
    slug,
    error: '',
    pendingCoverFile: null,
    clearCover: false,
    coverPreviewUrl: p.coverUrl || '',
    draft: {
      title: p.title,
      slug: p.slug,
      accent: p.accent || PROJECT_ACCENTS[0].hex,
      github: p.github || '',
      shelfNote: p.shelfNote || '',
      workspaceIds: board.workspaces.filter(w => (w.projects || []).includes(slug)).map(w => w.id)
    }
  };
  render();
  setTimeout(() => document.getElementById('projNameInp')?.focus(), 20);
}

function openLocalFolderModal(slug) {
  const p = board.projects[slug];
  if (!p) return;
  openMorePid = null;
  const existing = localPaths[slug] || {};
  projModal = {
    mode: 'local-folder',
    slug,
    path: existing.path || '',
    action: existing.action || 'copy',
    customUri: existing.customUri || 'cursor://file{path}'
  };
  render();
  setTimeout(() => document.getElementById('localFolderPathInp')?.focus(), 20);
}

function openArchiveConfirmModal(slug, state) {
  const p = board.projects[slug];
  if (!p) return;
  openMorePid = null;
  projModal = {
    mode: 'archive',
    slug,
    state,
    summary: ''
  };
  render();
  setTimeout(() => document.getElementById('archOutcomeInp')?.focus(), 20);
}

function closeProjectModal() {
  if (projModal?.coverPreviewUrl?.startsWith('blob:')) {
    URL.revokeObjectURL(projModal.coverPreviewUrl);
  }
  projModal = null;
  renderProjectModal();
}

function renderProjectModal() {
  if (!projModal) {
    projModalBackdropEl.classList.remove('open');
    projModalBackdropEl.innerHTML = '';
    return;
  }

  projModalBackdropEl.classList.add('open');

  if (projModal.mode === 'create') {
    const d = projModal.draft;
    projModalBackdropEl.innerHTML = `
      <form class="proj-modal" data-create-proj-form role="dialog" aria-label="New Project">
        <div class="proj-modal-head">
          <div class="proj-modal-title"><span>New Project</span></div>
          <button class="tool-ico" type="button" data-close-proj-modal aria-label="Close">✕</button>
        </div>
        <div class="proj-modal-body">
          <div class="proj-grid-2">
            <div class="proj-field">
              <label class="proj-label" for="newProjTitleInp">Name</label>
              <input class="field-input" id="newProjTitleInp" type="text" value="${escapeHtml(d.title)}" placeholder="e.g. Home NAS or vrtti" required>
            </div>
            <div class="proj-field">
              <label class="proj-label" for="newProjSlugInp">Slug (folder &amp; API)</label>
              <input class="field-input" id="newProjSlugInp" type="text" value="${escapeHtml(d.slug)}" placeholder="auto-from-name">
            </div>
          </div>

          <div class="proj-field">
            <span class="proj-label">Accent color</span>
            <div class="proj-accent-row">
              ${PROJECT_ACCENTS.map(a => `
                <button class="proj-accent-swatch ${String(d.accent).toLowerCase() === a.hex.toLowerCase() ? 'is-active' : ''}" type="button" style="background:${a.hex}" data-pick-proj-accent="${a.hex}" title="${escapeHtml(a.name)}"></button>
              `).join('')}
              <input class="proj-color-custom" id="projCustomAccentInp" type="color" value="${escapeHtml(d.accent || '#6699CC')}" title="Custom accent color">
            </div>
          </div>

          <div class="proj-grid-2">
            <div class="proj-field">
              <label class="proj-label" for="newProjGithubInp">Public GitHub repo (optional)</label>
              <input class="field-input" id="newProjGithubInp" type="text" value="${escapeHtml(d.github)}" placeholder="owner/repo">
            </div>
            <div class="proj-field">
              <label class="proj-label" for="newProjShelfInp">Shelf note (optional)</label>
              <input class="field-input" id="newProjShelfInp" type="text" value="${escapeHtml(d.shelfNote)}" placeholder="1-line note when shelved">
            </div>
          </div>

          <div class="proj-field">
            <label class="proj-label" for="newProjNotesInp">Notes &amp; todos (notes.txt)</label>
            <textarea class="field-input" id="newProjNotesInp" rows="4" placeholder="Where I left off...&#10;- [ ] First milestone">${escapeHtml(d.initialNotes)}</textarea>
          </div>

          <div class="proj-field">
            <span class="proj-label">Workspaces</span>
            <div class="proj-ws-pills">
              ${board.workspaces.map(w => `
                <label class="proj-ws-pill">
                  <input type="checkbox" value="${escapeHtml(w.id)}" data-proj-ws-chk="${escapeHtml(w.id)}" ${d.workspaceIds.includes(w.id) ? 'checked' : ''}>
                  <span class="ws-chk-dot" style="background:${escapeHtml(w.accent)}"></span>
                  <span>${escapeHtml(w.short)} · ${escapeHtml(w.name)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="proj-error ${projModal.error ? 'is-visible' : ''}">${escapeHtml(projModal.error || '')}</div>
        </div>
        <div class="proj-modal-foot">
          <span class="proj-hint">Creates _board/projects/&lt;slug&gt;/notes.txt</span>
          <div class="proj-modal-foot-right">
            <button class="st-btn" type="button" data-close-proj-modal>Cancel</button>
            <button class="st-btn is-active" type="submit">Create Project</button>
          </div>
        </div>
      </form>
    `;

    document.getElementById('newProjTitleInp')?.addEventListener('input', ev => {
      d.title = ev.target.value;
      if (!projModal.slugTouched) {
        d.slug = sanitizeSlug(d.title);
        const slugEl = document.getElementById('newProjSlugInp');
        if (slugEl) slugEl.value = d.slug;
      }
    });
    document.getElementById('newProjSlugInp')?.addEventListener('input', ev => {
      projModal.slugTouched = true;
      d.slug = ev.target.value;
    });
    document.getElementById('newProjGithubInp')?.addEventListener('input', ev => { d.github = ev.target.value; });
    document.getElementById('newProjShelfInp')?.addEventListener('input', ev => { d.shelfNote = ev.target.value; });
    document.getElementById('newProjNotesInp')?.addEventListener('input', ev => { d.initialNotes = ev.target.value; });
    document.getElementById('projCustomAccentInp')?.addEventListener('input', ev => {
      d.accent = ev.target.value;
      renderProjectModal();
    });
    return;
  }

  const p = board.projects[projModal.slug];
  if (!p) {
    closeProjectModal();
    return;
  }

  if (projModal.mode === 'settings') {
    const d = projModal.draft;
    const isPresetAccent = PROJECT_ACCENTS.some(a => a.hex.toLowerCase() === String(d.accent).toLowerCase());
    const previewUrl = projModal.clearCover ? '' : projModal.coverPreviewUrl;
    projModalBackdropEl.innerHTML = `
      <form class="proj-modal" data-proj-settings-form role="dialog" aria-label="Project Settings">
        <div class="proj-modal-head">
          <div class="proj-modal-title">
            ${ICONS.settings}
            <span>Project Settings</span>
          </div>
          <button class="tool-ico" type="button" data-close-proj-modal aria-label="Close">✕</button>
        </div>
        <div class="proj-modal-body">
          <div class="proj-cover-preview" id="projCoverPreview" style="--accent:${escapeHtml(d.accent)}">
            ${previewUrl ? `<img id="projCoverPreviewImg" src="${escapeHtml(previewUrl)}" alt="">` : ''}
            <div class="proj-cover-preview-label">
              <span id="projPreviewTitle">${escapeHtml(d.title || 'Untitled Project')}</span>
              <span class="col-age">${escapeHtml(d.slug || p.slug)}</span>
            </div>
          </div>

          <div class="proj-cover-controls">
            <span class="proj-label">Cover picture</span>
            <div class="proj-cover-btns">
              <label class="st-btn proj-file-label">
                <span>Upload image...</span>
                <input class="proj-file-input" id="projCoverFileInp" type="file" accept="image/*">
              </label>
              ${previewUrl ? `<button class="st-btn" type="button" data-clear-proj-cover>Clear cover</button>` : ''}
            </div>
          </div>

          <div class="proj-grid-2">
            <div class="proj-field">
              <label class="proj-label" for="projNameInp">Name</label>
              <input class="field-input" id="projNameInp" type="text" value="${escapeHtml(d.title)}" placeholder="Project title" required>
            </div>
            <div class="proj-field">
              <label class="proj-label" for="projSlugInp">Slug (API &amp; folder)</label>
              <input class="field-input" id="projSlugInp" type="text" value="${escapeHtml(d.slug)}" placeholder="project-slug">
            </div>
          </div>

          <div class="proj-field">
            <span class="proj-label">Accent color</span>
            <div class="proj-accent-row">
              ${PROJECT_ACCENTS.map(a => `
                <button class="proj-accent-swatch ${String(d.accent).toLowerCase() === a.hex.toLowerCase() ? 'is-active' : ''}" type="button" style="background:${a.hex}" data-pick-proj-accent="${a.hex}" title="${escapeHtml(a.name)}"></button>
              `).join('')}
              <input class="proj-color-custom" id="projCustomAccentInp" type="color" value="${escapeHtml(isPresetAccent ? d.accent : (d.accent || '#6699CC'))}" title="Custom accent color">
            </div>
          </div>

          <div class="proj-grid-2">
            <div class="proj-field">
              <label class="proj-label" for="projGithubInp">Public GitHub repository</label>
              <input class="field-input" id="projGithubInp" type="text" value="${escapeHtml(d.github)}" placeholder="owner/repo (optional)">
            </div>
            <div class="proj-field">
              <label class="proj-label" for="projShelfNoteInp">Shelf note</label>
              <input class="field-input" id="projShelfNoteInp" type="text" value="${escapeHtml(d.shelfNote)}" placeholder="1-line note when shelved">
            </div>
          </div>

          <div class="proj-field">
            <span class="proj-label">Workspaces</span>
            <div class="proj-ws-pills">
              ${board.workspaces.map(w => `
                <label class="proj-ws-pill">
                  <input type="checkbox" value="${escapeHtml(w.id)}" data-proj-ws-chk="${escapeHtml(w.id)}" ${d.workspaceIds.includes(w.id) ? 'checked' : ''}>
                  <span class="ws-chk-dot" style="background:${escapeHtml(w.accent)}"></span>
                  <span>${escapeHtml(w.short)} · ${escapeHtml(w.name)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="proj-error ${projModal.error ? 'is-visible' : ''}">${escapeHtml(projModal.error || '')}</div>
        </div>
        <div class="proj-modal-foot">
          <span class="proj-hint">PATCH /api/projects/${escapeHtml(p.slug)}</span>
          <div class="proj-modal-foot-right">
            <button class="st-btn" type="button" data-close-proj-modal>Cancel</button>
            <button class="st-btn is-active" type="submit">Save</button>
          </div>
        </div>
      </form>
    `;

    document.getElementById('projNameInp')?.addEventListener('input', ev => {
      d.title = ev.target.value;
      const tEl = document.getElementById('projPreviewTitle');
      if (tEl) tEl.textContent = d.title || 'Untitled Project';
    });
    document.getElementById('projSlugInp')?.addEventListener('input', ev => { d.slug = ev.target.value; });
    document.getElementById('projGithubInp')?.addEventListener('input', ev => { d.github = ev.target.value; });
    document.getElementById('projShelfNoteInp')?.addEventListener('input', ev => { d.shelfNote = ev.target.value; });
    document.getElementById('projCustomAccentInp')?.addEventListener('input', ev => {
      d.accent = ev.target.value;
      renderProjectModal();
    });
    document.getElementById('projCoverFileInp')?.addEventListener('change', ev => {
      const file = ev.target.files?.[0];
      if (!file) return;
      if (projModal.coverPreviewUrl?.startsWith('blob:')) URL.revokeObjectURL(projModal.coverPreviewUrl);
      projModal.pendingCoverFile = file;
      projModal.clearCover = false;
      projModal.coverPreviewUrl = URL.createObjectURL(file);
      renderProjectModal();
    });
    return;
  }

  if (projModal.mode === 'local-folder') {
    const hasSaved = Boolean(localPaths[p.slug]?.path);
    projModalBackdropEl.innerHTML = `
      <form class="proj-modal is-compact" data-local-folder-form role="dialog" aria-label="Local folder on this device">
        <div class="proj-modal-head">
          <div class="proj-modal-title">
            ${ICONS.folder}
            <span>Local folder · ${escapeHtml(p.title)}</span>
          </div>
          <button class="tool-ico" type="button" data-close-proj-modal aria-label="Close">✕</button>
        </div>
        <div class="proj-modal-body">
          <div class="proj-field">
            <label class="proj-label" for="localFolderPathInp">Folder path on this device</label>
            <input class="field-input" id="localFolderPathInp" type="text" value="${escapeHtml(projModal.path)}" placeholder="e.g. D:\\PROJECTS\\${escapeHtml(p.slug)} or /d/PROJECTS/${escapeHtml(p.slug)}">
            <span class="proj-hint">Saved only in this browser's localStorage so each workstation, VM, or laptop keeps its own path.</span>
          </div>
          <div class="proj-field">
            <label class="proj-label" for="localFolderActionSel">Header folder button action</label>
            <select class="field-input" id="localFolderActionSel">
              <option value="copy" ${projModal.action === 'copy' ? 'selected' : ''}>Copy path to clipboard</option>
              <option value="copy-cd" ${projModal.action === 'copy-cd' ? 'selected' : ''}>Copy cd "&lt;path&gt;" command</option>
              <option value="vscode" ${projModal.action === 'vscode' ? 'selected' : ''}>Open in VS Code (vscode://file/...)</option>
              <option value="custom" ${projModal.action === 'custom' ? 'selected' : ''}>Custom editor URI template</option>
            </select>
          </div>
          ${projModal.action === 'custom' ? `
            <div class="proj-field">
              <label class="proj-label" for="localFolderUriInp">Editor URI template ({path} placeholder)</label>
              <input class="field-input" id="localFolderUriInp" type="text" value="${escapeHtml(projModal.customUri)}" placeholder="cursor://file{path}">
            </div>
          ` : ''}
        </div>
        <div class="proj-modal-foot">
          ${hasSaved ? `<button class="st-btn can-btn" type="button" data-clear-local-folder>Clear</button>` : '<span></span>'}
          <div class="proj-modal-foot-right">
            <button class="st-btn" type="button" data-close-proj-modal>Cancel</button>
            <button class="st-btn is-active" type="submit">Save</button>
          </div>
        </div>
      </form>
    `;

    document.getElementById('localFolderPathInp')?.addEventListener('input', ev => { projModal.path = ev.target.value; });
    document.getElementById('localFolderActionSel')?.addEventListener('change', ev => {
      projModal.action = ev.target.value;
      renderProjectModal();
    });
    document.getElementById('localFolderUriInp')?.addEventListener('input', ev => { projModal.customUri = ev.target.value; });
    return;
  }

  if (projModal.mode === 'archive') {
    const isFin = projModal.state === 'finished';
    const fallback = firstLinePreview(p) || p.shelfNote || (isFin ? 'Completed.' : 'Cancelled.');
    projModalBackdropEl.innerHTML = `
      <form class="proj-modal is-compact" data-archive-confirm-form role="dialog" aria-label="Archive Project">
        <div class="proj-modal-head">
          <div class="proj-modal-title">
            <span>${isFin ? '✓ Archive as Finished' : '✕ Archive as Cancelled'} · ${escapeHtml(p.title)}</span>
          </div>
          <button class="tool-ico" type="button" data-close-proj-modal aria-label="Close">✕</button>
        </div>
        <div class="proj-modal-body">
          <div class="proj-field">
            <label class="proj-label" for="archOutcomeInp">${isFin ? 'Outcome summary (optional)' : 'Reason / summary (optional)'}</label>
            <input class="field-input" id="archOutcomeInp" type="text" value="${escapeHtml(projModal.summary)}" placeholder="${escapeHtml(fallback)}">
            <span class="proj-hint">Moves ${escapeHtml(p.title)} to _board/archive/ (restorable anytime).</span>
          </div>
        </div>
        <div class="proj-modal-foot">
          <span></span>
          <div class="proj-modal-foot-right">
            <button class="st-btn" type="button" data-close-proj-modal>Cancel</button>
            <button class="st-btn ${isFin ? 'fin-btn' : 'can-btn'}" type="submit">${isFin ? '✓ Archive as Finished' : '✕ Archive as Cancelled'}</button>
          </div>
        </div>
      </form>
    `;
    document.getElementById('archOutcomeInp')?.addEventListener('input', ev => { projModal.summary = ev.target.value; });
  }
}

// --- Phone Navigation & Rendering ---

function enterSolo(slug) {
  if (!board.projects[slug]) return;
  savedScrollY = window.scrollY;
  soloProjectId = slug;
  try { history.pushState({ solo: slug }, ''); } catch {}
  renderMobile();
  window.scrollTo({ top: 0 });
}

function exitSolo(fromPopState = false) {
  if (!soloProjectId) return;
  soloProjectId = null;
  if (!fromPopState && history.state?.solo) {
    try { history.back(); } catch {}
  }
  renderMobile();
  window.scrollTo({ top: savedScrollY });
}

window.addEventListener('popstate', () => {
  if (soloProjectId) exitSolo(true);
});

function renderMobile() {
  const { ws, openProjects, shelvedProjects, archivedProjects } = getWorkspaceLists(board, uiPrefs);
  if (!ws) return;
  const term = mobQuery.trim().toLowerCase();

  // Focus Alone: single project full-screen view
  if (soloProjectId && board.projects[soloProjectId] && !board.projects[soloProjectId].archive) {
    const p = board.projects[soloProjectId];
    mobShellEl.innerHTML = `
      <article class="solo-frame" style="--accent:${escapeHtml(p.accent)}">
        <div class="solo-cover">
          ${p.coverUrl ? `<img src="${escapeHtml(p.coverUrl)}" alt="${escapeHtml(p.title)}">` : ''}
          <div class="solo-cover-bottom">
            <h2 class="solo-title">${escapeHtml(p.title)}</h2>
            <span class="col-age">${escapeHtml(formatRelativeAge(p.updatedAt))}</span>
          </div>
        </div>
        <div class="col-cards">
          ${renderUnifiedCardStackHtml(p, { term, editingKey, expandedMoreSet, expandedAiIds, refreshingGithubSlugs })}
        </div>
      </article>
    `;

    mobBarEl.innerHTML = `
      <button class="mbtn active" type="button" data-exit-solo>← Back</button>
      <div class="mob-bar-right">
        <div class="col-more-wrap">
          <button class="mbtn ico" type="button" data-toggle-more="${escapeHtml(p.slug)}" title="Project settings and actions">⋯</button>
          <div class="col-more-menu solo-more-menu ${openMorePid === p.slug ? 'open' : ''}">
            ${renderProjectMoreMenuItemsHtml(p, { isMobile: true })}
          </div>
        </div>
        <button class="mbtn" type="button" data-solo-shelve="${escapeHtml(p.slug)}">Shelve →</button>
      </div>
    `;
    sheetBackdropEl.classList.remove('open');
    return;
  }

  // 2-State Global Overview (Closed <-> With Todos)
  const filtered = term ? openProjects.filter(p => projectMatches(p, term)) : openProjects;
  const allTodosShown = filtered.length > 0 && filtered.every(p => todosOpenIds.has(p.slug));

  const activeEl = document.activeElement;
  const wasSearchFocused = activeEl?.id === 'mobSearchInput';
  const selStart = wasSearchFocused ? activeEl.selectionStart : null;

  mobShellEl.innerHTML = `
    <div class="mob-search-strip ${mobSearchOpen ? 'open' : ''}">
      ${ICONS.search}
      <input id="mobSearchInput" type="text" value="${escapeHtml(mobQuery)}" placeholder="Filter projects, commits, PRs, AI &amp; todos...">
      <button class="tool-ico" type="button" data-close-mob-search>✕</button>
    </div>

    ${renderSearchGhostHtml(archivedProjects, term)}

    ${filtered.length === 0
      ? `
        <div class="empty-board-state">
          <div class="empty-board-card">
            <h2>${term ? 'No matching projects' : `${escapeHtml(ws.name)} is empty`}</h2>
            <p>${term ? 'Try a different filter term or check Archive.' : 'Create your first project column to start tracking notes, todos, GitHub activity, and photos.'}</p>
            ${!term ? `<div class="empty-board-actions"><button class="st-btn is-active" type="button" data-open-new-project>+ New Project</button></div>` : ''}
          </div>
        </div>
      `
      : filtered.map(p => {
        const showTodos = todosOpenIds.has(p.slug);
        const openTodos = countOpenTodos(p);
        const liveAi = (p.aiSessions || []).find(s => s.status === 'running' || s.status === 'input');
        const openPrs = p.github ? (p.githubFeed?.prs || []).filter(pr => pr.state !== 'merged').length : 0;
        return `
          <article class="ov-item ${showTodos ? 'with-todos' : ''}" style="--accent:${escapeHtml(p.accent)}">
            <div class="ov-header" data-toggle-ov-todos="${escapeHtml(p.slug)}">
              ${p.coverUrl ? `<img class="ov-bg" src="${escapeHtml(p.coverUrl)}" alt="">` : ''}
              <div class="ov-row1">
                <div class="ov-title">
                  <i class="col-dot"></i>
                  <span>${escapeHtml(p.title)}</span>
                </div>
                <div class="ov-right">
                  ${liveAi ? `<span class="ov-mini-pill" title="Active AI session"><i class="ai-dot ${escapeHtml(liveAi.status)}"></i>AI</span>` : ''}
                  ${openPrs > 0 ? `<span class="ov-mini-pill" title="${openPrs} open PRs">⑂ ${openPrs}</span>` : ''}
                  ${openTodos > 0 ? `<span class="ov-todo-count">${openTodos}</span>` : ''}
                  <button class="ov-focus-btn" type="button" data-focus-alone="${escapeHtml(p.slug)}" title="Open ${escapeHtml(p.title)} alone">
                    ${ICONS.solo}
                  </button>
                </div>
              </div>
              <div class="ov-row2">
                <span class="ov-preview">${escapeHtml(firstLinePreview(p))}</span>
                <span class="ov-age">${escapeHtml(formatRelativeAge(p.updatedAt))}</span>
              </div>
            </div>

            <div class="ov-todos-tray">
              ${renderPhoneTodosTrayHtml(p)}
              <div class="ov-todos-footer">
                <button class="ov-open-link" type="button" data-focus-alone="${escapeHtml(p.slug)}">Open project ⤢</button>
              </div>
            </div>
          </article>
        `;
      }).join('')}
  `;

  const mobSearchInp = document.getElementById('mobSearchInput');
  mobSearchInp?.addEventListener('input', ev => {
    mobQuery = ev.target.value;
    renderMobile();
  });
  if (wasSearchFocused && mobSearchInp) {
    mobSearchInp.focus();
    if (typeof selStart === 'number') mobSearchInp.setSelectionRange(selStart, selStart);
  }

  // Strictly 4 controls in the mobile Overview bottom thumb bar per DESIGN.md.
  mobBarEl.innerHTML = `
    <button class="mbtn ws-trigger" type="button" data-mob-sheet="ws" title="Switch Workspace">
      <span class="mbtn-ws-dot" style="background:${escapeHtml(ws.accent)};"></span>
      <span>${escapeHtml(ws.short)} ▾</span>
    </button>

    <div class="mob-bar-right">
      <button class="mbtn ico ${allTodosShown ? 'active' : ''}" type="button" id="btnToggleAllTodos"
              title="${allTodosShown ? 'Collapse all todos' : 'Show todos for all projects'}"
              aria-label="Toggle todos across all projects">
        ${allTodosShown ? ICONS.foldClosed : ICONS.foldTodos}
      </button>

      <button class="mbtn ico ${mobSearchOpen || mobQuery ? 'active' : ''}" type="button" data-toggle-mob-search title="Search" aria-label="Search">
        ${ICONS.search}
      </button>

      <button class="mbtn" type="button" data-mob-sheet="shelf" title="Shelf">
        ${ICONS.shelf}<span>${shelvedProjects.length}</span>
      </button>
    </div>
  `;

  sheetBackdropEl.classList.toggle('open', Boolean(sheetMode));
  if (!sheetMode) {
    sheetEl.innerHTML = '';
    return;
  }

  if (sheetMode === 'ws') {
    const fin = archivedProjects.filter(p => p.archive?.state === 'finished').length;
    const can = archivedProjects.filter(p => p.archive?.state === 'cancelled').length;
    const curTheme = getThemeMeta(activeTheme);
    sheetEl.innerHTML = `
      <div class="sheet-pill"></div>
      <div class="sheet-head"><span>Workspaces</span><button class="tool-ico" type="button" data-close-sheet>✕</button></div>
      ${board.workspaces.map(w => {
        const liveCount = (w.projects || []).filter(slug => board.projects[slug] && !board.projects[slug].archive).length;
        return `
          <button class="sheet-opt ${w.id === ws.id ? 'current' : ''}" type="button" data-pick-ws="${escapeHtml(w.id)}">
            <span class="sheet-ws-swatch" style="background:${escapeHtml(w.accent)};"></span>
            <strong class="sheet-opt-grow">${escapeHtml(w.name)}</strong>
            <span class="sheet-opt-meta">${liveCount}</span>
          </button>
        `;
      }).join('')}
      <div class="sheet-arch-wrap">
        <button class="sheet-opt sheet-arch-btn" type="button" data-open-new-project>
          <span class="sheet-arch-icon">+</span>
          <div class="sheet-opt-grow">
            <div class="sheet-arch-title">New Project</div>
            <div class="sheet-arch-sub">Add a project column to ${escapeHtml(ws.name)}</div>
          </div>
        </button>
        <button class="sheet-opt sheet-arch-btn" type="button" data-mob-sheet="theme">
          <span class="sheet-arch-icon">${ICONS.palette}</span>
          <div class="sheet-opt-grow">
            <div class="sheet-arch-title">Theme · ${escapeHtml(curTheme.name)}</div>
            <div class="sheet-arch-sub">${escapeHtml(curTheme.sub)}</div>
          </div>
          ${renderThemeSwatchesHtml(curTheme.swatches)}
        </button>
        <button class="sheet-opt sheet-arch-btn" type="button" data-open-archive-modal>
          <span class="sheet-arch-icon">${ICONS.archive}</span>
          <div class="sheet-opt-grow">
            <div class="sheet-arch-title">Archive (${archivedProjects.length})</div>
            <div class="sheet-arch-sub">${fin} finished · ${can} cancelled</div>
          </div>
          <span class="sheet-opt-meta">View →</span>
        </button>
      </div>
    `;
  } else if (sheetMode === 'theme') {
    const darkThemes = THEMES.filter(t => t.group === 'dark');
    const lightThemes = THEMES.filter(t => t.group === 'light');
    const mobItemHtml = t => `
      <button class="sheet-opt ${t.id === activeTheme ? 'current' : ''}" type="button" data-pick-theme-mob="${t.id}">
        ${renderThemeSwatchesHtml(t.swatches)}
        <div class="sheet-opt-grow">
          <div class="sheet-opt-name">${escapeHtml(t.name)}</div>
          <div class="sheet-opt-note">${escapeHtml(t.sub)}</div>
        </div>
        ${t.id === activeTheme ? `<span class="sheet-opt-cta">Active</span>` : ''}
      </button>
    `;
    sheetEl.innerHTML = `
      <div class="sheet-pill"></div>
      <div class="sheet-head">
        <span>Theme</span>
        <button class="tool-ico" type="button" data-mob-sheet="ws">← Workspaces</button>
      </div>
      <div class="sheet-group-label">Dark</div>
      ${darkThemes.map(mobItemHtml).join('')}
      <div class="sheet-group-label">Light &amp; Paper</div>
      ${lightThemes.map(mobItemHtml).join('')}
    `;
  } else if (sheetMode === 'shelf') {
    sheetEl.innerHTML = `
      <div class="sheet-pill"></div>
      <div class="sheet-head"><span>Shelf (${shelvedProjects.length})</span><button class="tool-ico" type="button" data-close-sheet>✕</button></div>
      ${shelvedProjects.length === 0
        ? `<div class="sheet-empty">Shelf is empty.</div>`
        : shelvedProjects.map(p => `
          <button class="sheet-opt" type="button" data-unshelve-mob="${escapeHtml(p.slug)}">
            ${p.coverUrl ? `<img class="sheet-thumb" src="${escapeHtml(p.coverUrl)}" alt="">` : '<span class="sheet-thumb spine-thumb-empty"></span>'}
            <div class="sheet-opt-grow">
              <div class="sheet-opt-name">${escapeHtml(p.title)}</div>
              <div class="sheet-opt-note">${escapeHtml(p.shelfNote || '')}</div>
            </div>
            <span class="sheet-opt-cta">← Open</span>
          </button>
        `).join('')}
    `;
  }
}

// --- Main Desktop + Shared Render ---

function render(opts = {}) {
  applyMinimapHeight(uiPrefs.minimapHeight || 42);
  const { ws, openProjects, shelvedProjects, archivedProjects } = getWorkspaceLists(board, uiPrefs);
  if (!ws) return;
  const term = searchQuery.trim().toLowerCase();

  renderWorkspacesRail(archivedProjects);
  renderWorkspacePopover();
  centerNoticeEl.innerHTML = renderSearchGhostHtml(archivedProjects, term);

  if (openProjects.length === 0) {
    rowEl.innerHTML = `
      <div class="empty-board-state">
        <div class="empty-board-card">
          <h2>${escapeHtml(ws.name)} is empty</h2>
          <p>${shelvedProjects.length > 0
            ? 'All projects in this workspace are currently on the Shelf. Click any spine on the right to open one, or create a new project.'
            : 'Create your first project column to start tracking notes, checkboxes, public GitHub repos, AI sessions, and photos.'}</p>
          <div class="empty-board-actions">
            <button class="st-btn is-active" type="button" data-open-new-project>+ New Project</button>
          </div>
        </div>
      </div>
    `;
  } else {
    rowEl.innerHTML = openProjects.map((p, idx) => {
      const w = getColWidth(uiPrefs, ws.id, p.slug);
      const pMatch = projectMatches(p, term);
      const localEntry = localPaths[p.slug];
      const isCopied = copiedFolderPid === p.slug;
      return `
        <article class="pcol ${term && !pMatch ? 'search-miss' : ''} ${openMorePid === p.slug ? 'menu-open' : ''}" id="col-${escapeHtml(p.slug)}" data-col-id="${escapeHtml(p.slug)}" style="--accent:${escapeHtml(p.accent)}; --col-w:${w}px;">
          <div class="col-cover" draggable="true" data-col-drag="${escapeHtml(p.slug)}">
            <div class="col-cover-media">
              ${p.coverUrl ? `<img class="col-cover-img" src="${escapeHtml(p.coverUrl)}" alt="${escapeHtml(p.title)}">` : ''}
            </div>
            <div class="col-cover-top">
              <div class="col-top-btns">
                ${localEntry?.path ? `
                  <button class="col-hdr-btn desktop-only ${isCopied ? 'is-copied' : ''}" type="button" data-trigger-local-folder="${escapeHtml(p.slug)}" title="${escapeHtml(formatLocalFolderTooltip(localEntry))}">
                    ${isCopied ? '✓ Copied' : ICONS.folder}
                  </button>
                ` : ''}
                ${idx > 0 ? `<button class="col-hdr-btn" type="button" data-col-step="${escapeHtml(p.slug)}|-1" title="Move left">←</button>` : ''}
                ${idx < openProjects.length - 1 ? `<button class="col-hdr-btn" type="button" data-col-step="${escapeHtml(p.slug)}|1" title="Move right">→</button>` : ''}
                <button class="col-hdr-btn" type="button" data-shelve="${escapeHtml(p.slug)}">Shelve →</button>
                <div class="col-more-wrap">
                  <button class="col-hdr-btn" type="button" data-toggle-more="${escapeHtml(p.slug)}" title="Project settings and actions">⋯</button>
                  <div class="col-more-menu ${openMorePid === p.slug ? 'open' : ''}">
                    ${renderProjectMoreMenuItemsHtml(p, { isMobile: false })}
                  </div>
                </div>
              </div>
            </div>
            <div class="col-cover-bottom">
              <h2 class="col-title">${escapeHtml(p.title)}</h2>
              <span class="col-age">${escapeHtml(formatRelativeAge(p.updatedAt))}</span>
            </div>
          </div>
          <div class="col-cards" data-cards-list="${escapeHtml(p.slug)}">
            ${renderUnifiedCardStackHtml(p, { term, editingKey, expandedMoreSet, expandedAiIds, refreshingGithubSlugs })}
          </div>
        </article>
        <div class="col-gutter" data-gutter-for="${escapeHtml(p.slug)}" title="Drag to resize · Double-click to reset"></div>
      `;
    }).join('');
  }

  renderShelf(shelvedProjects);
  renderMinimap();
  renderArchiveModal(archivedProjects);
  renderProjectModal();
  renderGalleryLightbox();
  bindRowInteractions();
  renderMobile();

  if (editingKey) {
    const ta = document.querySelector(`[data-editor="${CSS.escape(editingKey)}"] textarea`);
    if (ta && document.activeElement !== ta) {
      ta.focus();
      ta.setSelectionRange(ta.value.length, ta.value.length);
    }
  }

  if (opts.newlyOpenedId) {
    document.getElementById(`col-${opts.newlyOpenedId}`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

// --- Row Drag/Drop & Resize Bindings ---

async function persistWorkspaceOrder(ws) {
  saveCachedBoard(board);
  try {
    await api.patchWorkspace(ws.id, { projects: ws.projects, shelved: ws.shelved });
  } catch (err) {
    showToast(err.message, { isError: true });
    refreshBoardFromServer({ silent: true });
  }
}

async function persistCardOrder(p) {
  saveCachedBoard(board);
  try {
    const updated = await api.patchProject(p.slug, { cards: serializeCardsForPatch(p.cards) });
    applyProjectUpdate(updated);
  } catch (err) {
    showToast(err.message, { isError: true });
    refreshBoardFromServer({ silent: true });
  }
}

function bindRowInteractions() {
  const ws = getActiveWorkspace(board, uiPrefs);
  if (!ws) return;

  document.querySelectorAll('[data-col-drag], [data-shelf-drag]').forEach(el => {
    el.addEventListener('dragstart', e => {
      if (e.target.closest('button')) { e.preventDefault(); return; }
      e.stopPropagation();
      draggedCard = null;
      draggedColId = el.dataset.colDrag || el.dataset.shelfDrag;
      el.closest('.pcol')?.classList.add('col-dragging');
      e.dataTransfer.setData('text/plain', draggedColId);
    });
    el.addEventListener('dragend', () => {
      draggedColId = null;
      document.querySelectorAll('.col-dragging, .col-drop-before, .drag-target').forEach(x => {
        x.classList.remove('col-dragging', 'col-drop-before', 'drag-target');
      });
      shelfEl.classList.remove('drag-over');
    });
  });

  rowEl.querySelectorAll('.pcol').forEach(colEl => {
    const colSlug = colEl.dataset.colId;
    colEl.addEventListener('dragover', e => {
      if (draggedColId && draggedColId !== colSlug) {
        e.preventDefault();
        document.querySelectorAll('.col-drop-before').forEach(x => x.classList.remove('col-drop-before'));
        colEl.classList.add('col-drop-before');
      }
    });
    colEl.addEventListener('dragleave', () => colEl.classList.remove('col-drop-before'));
    colEl.addEventListener('drop', e => {
      colEl.classList.remove('col-drop-before');
      if (draggedColId && draggedColId !== colSlug) {
        e.preventDefault();
        ws.shelved = (ws.shelved || []).filter(s => s !== draggedColId);
        ws.projects = ws.projects.filter(s => s !== draggedColId);
        const tIdx = ws.projects.indexOf(colSlug);
        ws.projects.splice(tIdx < 0 ? ws.projects.length : tIdx, 0, draggedColId);
        render();
        persistWorkspaceOrder(ws);
      }
    });
  });

  document.querySelectorAll('[data-card]').forEach(cardEl => {
    cardEl.addEventListener('dragstart', e => {
      if (e.target.closest('button, input, textarea, select, a, form')) { e.preventDefault(); return; }
      e.stopPropagation();
      const [slug, cardId] = cardEl.dataset.card.split('|');
      draggedColId = null;
      draggedCard = { slug, cardId };
      cardEl.classList.add('card-dragging');
      e.dataTransfer.setData('text/plain', cardEl.dataset.card);
    });
    cardEl.addEventListener('dragend', () => {
      draggedCard = null;
      cardEl.classList.remove('card-dragging');
      document.querySelectorAll('.card-drop-above').forEach(x => x.classList.remove('card-drop-above'));
    });
    cardEl.addEventListener('dragover', e => {
      if (!draggedCard) return;
      const [dstSlug, dstCid] = cardEl.dataset.card.split('|');
      if (dstSlug !== draggedCard.slug || dstCid === draggedCard.cardId) return;
      e.preventDefault();
      e.stopPropagation();
      document.querySelectorAll('.card-drop-above').forEach(x => x.classList.remove('card-drop-above'));
      cardEl.classList.add('card-drop-above');
    });
    cardEl.addEventListener('dragleave', () => cardEl.classList.remove('card-drop-above'));
    cardEl.addEventListener('drop', e => {
      if (!draggedCard) return;
      const [dstSlug, dstCid] = cardEl.dataset.card.split('|');
      if (dstSlug !== draggedCard.slug || dstCid === draggedCard.cardId) return;
      e.preventDefault();
      e.stopPropagation();
      cardEl.classList.remove('card-drop-above');
      const p = board.projects[dstSlug];
      if (!p) return;
      const srcIdx = p.cards.findIndex(c => c.id === draggedCard.cardId);
      const dstIdx = p.cards.findIndex(c => c.id === dstCid);
      if (srcIdx < 0 || dstIdx < 0) return;
      const [moved] = p.cards.splice(srcIdx, 1);
      const insertAt = p.cards.findIndex(c => c.id === dstCid);
      p.cards.splice(insertAt < 0 ? p.cards.length : insertAt, 0, moved);
      render();
      persistCardOrder(p);
    });
  });

  rowEl.querySelectorAll('[data-gutter-for]').forEach(gutter => {
    const slug = gutter.dataset.gutterFor;
    const colEl = document.getElementById(`col-${slug}`);
    if (!colEl) return;
    let active = false;
    let startX = 0;
    let startW = 340;
    const onMove = e => {
      if (!active) return;
      const nextW = Math.max(185, Math.min(820, Math.round(startW + (e.clientX - startX))));
      colEl.style.setProperty('--col-w', `${nextW}px`);
      setColWidth(uiPrefs, ws.id, slug, nextW);
      renderMinimap();
    };
    const finish = () => {
      if (!active) return;
      active = false;
      gutter.classList.remove('is-resizing');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      saveUiPrefs(uiPrefs);
    };
    gutter.addEventListener('pointerdown', e => {
      e.preventDefault();
      active = true;
      startX = e.clientX;
      startW = colEl.getBoundingClientRect().width;
      gutter.classList.add('is-resizing');
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', finish);
      window.addEventListener('pointercancel', finish);
    });
    gutter.addEventListener('dblclick', () => {
      setColWidth(uiPrefs, ws.id, slug, 340);
      saveUiPrefs(uiPrefs);
      render();
    });
  });

  document.querySelectorAll('[data-dbl-edit]').forEach(el => {
    el.addEventListener('dblclick', e => {
      if (e.target.closest('input, button, form, a, img')) return;
      editingKey = el.dataset.dblEdit;
      render();
    });
  });
}

// --- Minimap, Search & Shelf Events ---

minimapRowEl.addEventListener('wheel', e => {
  const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
  if (rawDelta === 0) return;
  e.preventDefault();
  scrollerEl.scrollLeft += (e.deltaMode === 1 ? rawDelta * 36 : rawDelta * 1.35);
  syncLens();
}, { passive: false });

minimapTrackEl.addEventListener('pointerdown', e => {
  const scrubAt = clientX => {
    const rect = minimapTrackEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    scrollerEl.scrollLeft = ratio * scrollerEl.scrollWidth - scrollerEl.clientWidth / 2;
    syncLens();
  };
  scrubAt(e.clientX);
  const onMove = ev => scrubAt(ev.clientX);
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
});

mmHeightResizerEl.addEventListener('pointerdown', e => {
  e.preventDefault();
  const startY = e.clientY;
  const startH = minimapTrackEl.getBoundingClientRect().height;
  mmHeightResizerEl.classList.add('dragging');
  const onMove = ev => {
    uiPrefs.minimapHeight = applyMinimapHeight(startH + (ev.clientY - startY));
  };
  const onUp = () => {
    mmHeightResizerEl.classList.remove('dragging');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    saveUiPrefs(uiPrefs);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
});
mmHeightResizerEl.addEventListener('dblclick', () => {
  uiPrefs.minimapHeight = applyMinimapHeight(42);
  saveUiPrefs(uiPrefs);
});

scrollerEl.addEventListener('scroll', syncLens, { passive: true });
window.addEventListener('resize', syncLens);

searchBtnEl.addEventListener('click', () => {
  if (!searchExpanded) setSearchOpen(true);
  else if (!searchQuery.trim()) setSearchOpen(false);
  else searchFieldEl.focus();
});
searchFieldEl.addEventListener('input', () => {
  searchQuery = searchFieldEl.value;
  render();
});
searchFieldEl.addEventListener('blur', () => {
  if (!searchQuery.trim()) setSearchOpen(false);
});
searchFieldEl.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    searchQuery = '';
    searchFieldEl.value = '';
    setSearchOpen(false);
    searchFieldEl.blur();
    render();
  }
});

shelfEl.addEventListener('dragover', e => {
  if (!draggedColId) return;
  e.preventDefault();
  shelfEl.classList.add('drag-over');
});
shelfEl.addEventListener('dragleave', e => {
  if (!shelfEl.contains(e.relatedTarget)) shelfEl.classList.remove('drag-over');
});
shelfEl.addEventListener('drop', async e => {
  if (!draggedColId) return;
  e.preventDefault();
  shelfEl.classList.remove('drag-over');
  const slug = draggedColId;
  const ws = getActiveWorkspace(board, uiPrefs);
  if (ws && !ws.shelved.includes(slug)) {
    ws.shelved.push(slug);
    render();
    try {
      await api.shelveProject(ws.id, slug);
      saveCachedBoard(board);
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
  }
});

function applyQuickResize(variant) {
  const { ws, openProjects } = getWorkspaceLists(board, uiPrefs);
  if (!ws || !openProjects.length) return;
  if (variant === 'fit') {
    const avail = scrollerEl.clientWidth - 28 - (openProjects.length * 14);
    const each = Math.max(185, Math.floor(avail / openProjects.length));
    openProjects.forEach(p => setColWidth(uiPrefs, ws.id, p.slug, each));
  } else if (variant === 'equal') {
    openProjects.forEach(p => setColWidth(uiPrefs, ws.id, p.slug, 340));
  } else if (variant === 'compact') {
    openProjects.forEach(p => setColWidth(uiPrefs, ws.id, p.slug, 235));
  } else if (variant === 'wide') {
    openProjects.forEach(p => setColWidth(uiPrefs, ws.id, p.slug, 445));
  }
  saveUiPrefs(uiPrefs);
  render();
}

// --- Photo Upload Input ---

photoUploadInputEl?.addEventListener('change', async () => {
  const files = photoUploadInputEl.files;
  const slug = photoUploadTargetSlug;
  photoUploadTargetSlug = null;
  if (!slug || !files || !files.length) return;
  try {
    setSyncStatus('Uploading photos...', 'busy');
    const updated = await api.uploadPhotos(slug, files);
    applyProjectUpdate(updated);
    setSyncStatus('');
    showToast(`Uploaded ${files.length} photo${files.length === 1 ? '' : 's'}`);
    render();
  } catch (err) {
    setSyncStatus('');
    showToast(err.message, { isError: true });
  } finally {
    photoUploadInputEl.value = '';
  }
});

// --- Auth Form & Topbar Buttons ---

authLoginFormEl?.addEventListener('submit', async e => {
  e.preventDefault();
  const token = authTokenInputEl?.value.trim();
  if (!token) return;
  try {
    await api.login(token);
    isAuthenticated = true;
    authTokenInputEl.value = '';
    setAuthGateOpen(false);
    if (btnLogoutEl) btnLogoutEl.hidden = !authRequired;
    await refreshBoardFromServer();
  } catch (err) {
    setAuthGateOpen(true, err.message || 'Invalid token.');
  }
});

btnLogoutEl?.addEventListener('click', async () => {
  try { await api.logout(); } catch {}
  await clearCachedBoard();
  board = createEmptySnapshot();
  isAuthenticated = false;
  render();
  setAuthGateOpen(true);
});

btnRefreshBoardEl?.addEventListener('click', () => {
  refreshBoardFromServer();
});

// --- Helper for saving open inline text editor ---

async function saveOpenTextEditor(key) {
  const [slug] = key.split('|');
  const box = document.querySelector(`[data-editor="${CSS.escape(key)}"]`);
  const ta = box?.querySelector('textarea');
  if (!box || !ta) return;
  const filename = box.dataset.editorFile || 'notes.txt';
  const nextContent = ta.value;

  const p = board.projects[slug];
  const card = p?.cards?.find(c => c.type === 'file' && c.file === filename);
  if (card) card.content = nextContent;
  editingKey = null;
  render();

  try {
    const updated = await api.saveFile(slug, filename, nextContent);
    applyProjectUpdate(updated);
    render();
  } catch (err) {
    showToast(err.message, { isError: true });
    refreshBoardFromServer({ silent: true });
  }
}

async function triggerGithubRefresh(slug) {
  if (refreshingGithubSlugs.has(slug)) return;
  refreshingGithubSlugs.add(slug);
  render();
  try {
    const res = await api.refreshGithub(slug);
    if (res?.project) applyProjectUpdate(res.project);
    showToast('GitHub feed updated');
  } catch (err) {
    showToast(err.message || 'GitHub refresh failed.', { isError: true });
  } finally {
    refreshingGithubSlugs.delete(slug);
    render();
  }
}

// --- Delegated Form Submissions ---

document.addEventListener('submit', async e => {
  // Create Project
  if (e.target.closest('[data-create-proj-form]') && projModal?.mode === 'create') {
    e.preventDefault();
    const d = projModal.draft;
    try {
      const created = await api.createProject({
        title: d.title,
        slug: d.slug || undefined,
        accent: d.accent,
        github: d.github || undefined,
        shelfNote: d.shelfNote || undefined,
        initialNotes: d.initialNotes,
        workspaces: d.workspaceIds
      });
      closeProjectModal();
      await refreshBoardFromServer({ silent: true });
      showToast(`Created ${created.title}`);
      if (created.github) {
        setTimeout(() => refreshBoardFromServer({ silent: true }), 1800);
      }
    } catch (err) {
      projModal.error = err.message || 'Could not create project.';
      renderProjectModal();
    }
    return;
  }

  // Project Settings
  if (e.target.closest('[data-proj-settings-form]') && projModal?.mode === 'settings') {
    e.preventDefault();
    const oldSlug = projModal.slug;
    const d = projModal.draft;
    const pendingCover = projModal.pendingCoverFile;
    const clearCover = projModal.clearCover;
    const prevGithub = board.projects[oldSlug]?.github || '';

    try {
      const updated = await api.patchProject(oldSlug, {
        title: d.title,
        slug: d.slug,
        accent: d.accent,
        shelfNote: d.shelfNote,
        github: d.github.trim() ? d.github.trim() : undefined,
        clearGithub: !d.github.trim(),
        workspaces: d.workspaceIds
      });

      const finalSlug = updated.slug;
      if (finalSlug !== oldSlug) {
        if (Object.prototype.hasOwnProperty.call(localPaths, oldSlug)) {
          localPaths[finalSlug] = localPaths[oldSlug];
          delete localPaths[oldSlug];
          saveLocalPaths(localPaths);
        }
        Object.values(uiPrefs.widths || {}).forEach(map => {
          if (map && Object.prototype.hasOwnProperty.call(map, oldSlug)) {
            map[finalSlug] = map[oldSlug];
            delete map[oldSlug];
          }
        });
        saveUiPrefs(uiPrefs);
        if (soloProjectId === oldSlug) soloProjectId = finalSlug;
      }

      if (pendingCover) {
        await api.uploadCover(finalSlug, pendingCover);
      } else if (clearCover) {
        await api.deleteCover(finalSlug);
      }

      closeProjectModal();
      await refreshBoardFromServer({ silent: true });
      showToast('Project settings saved');
      if (d.github.trim() && d.github.trim().toLowerCase() !== prevGithub.toLowerCase()) {
        setTimeout(() => refreshBoardFromServer({ silent: true }), 1800);
      }
    } catch (err) {
      projModal.error = err.message || 'Could not save settings.';
      renderProjectModal();
    }
    return;
  }

  // Local folder (per-browser only)
  if (e.target.closest('[data-local-folder-form]') && projModal?.mode === 'local-folder') {
    e.preventDefault();
    const cleanPath = String(projModal.path || '').trim();
    if (cleanPath) {
      localPaths[projModal.slug] = {
        path: cleanPath,
        action: projModal.action || 'copy',
        customUri: String(projModal.customUri || '').trim()
      };
    } else {
      delete localPaths[projModal.slug];
    }
    closeProjectModal();
    saveLocalPaths(localPaths);
    render();
    return;
  }

  // Archive confirm
  if (e.target.closest('[data-archive-confirm-form]') && projModal?.mode === 'archive') {
    e.preventDefault();
    const { slug, state, summary } = projModal;
    try {
      await api.archiveProject(slug, { state, summary });
      if (soloProjectId === slug) soloProjectId = null;
      closeProjectModal();
      await refreshBoardFromServer({ silent: true });
      showToast(state === 'finished' ? 'Archived as Finished' : 'Archived as Cancelled');
    } catch (err) {
      showToast(err.message, { isError: true });
    }
    return;
  }

  // Inline "+ Add todo..." inside a card
  const cardForm = e.target.closest('[data-add-todo-card]');
  if (cardForm) {
    e.preventDefault();
    const inp = cardForm.querySelector('.todo-add-input');
    const text = inp?.value.trim();
    if (!text) return;
    const key = cardForm.dataset.addTodoCard;
    const [slug, filename] = key.split('|');
    const p = board.projects[slug];
    const c = p?.cards?.find(x => x.type === 'file' && x.file === filename);
    if (c) c.content = appendTodoLine(c.content, text);
    const inMob = Boolean(cardForm.closest('#mobShell'));
    render();
    (inMob ? mobShellEl : rowEl)?.querySelector(`[data-add-todo-card="${CSS.escape(key)}"] .todo-add-input`)?.focus();
    try {
      const updated = await api.addTodo(slug, text, filename);
      applyProjectUpdate(updated);
      render();
      (inMob ? mobShellEl : rowEl)?.querySelector(`[data-add-todo-card="${CSS.escape(key)}"] .todo-add-input`)?.focus();
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }

  // Inline "+ Add todo..." inside phone Overview tray
  const projForm = e.target.closest('[data-add-todo-proj]');
  if (projForm) {
    e.preventDefault();
    const inp = projForm.querySelector('.todo-add-input');
    const text = inp?.value.trim();
    if (!text) return;
    const slug = projForm.dataset.addTodoProj;
    const p = board.projects[slug];
    const primary = getPrimaryTextCard(p);
    if (primary) primary.content = appendTodoLine(primary.content, text);
    render();
    mobShellEl?.querySelector(`[data-add-todo-proj="${CSS.escape(slug)}"] .todo-add-input`)?.focus();
    try {
      const updated = await api.addTodo(slug, text, primary?.file);
      applyProjectUpdate(updated);
      render();
      mobShellEl?.querySelector(`[data-add-todo-proj="${CSS.escape(slug)}"] .todo-add-input`)?.focus();
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
  }
});

// --- Keyboard Shortcuts ---

document.addEventListener('keydown', e => {
  if (editingKey && (e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    saveOpenTextEditor(editingKey);
    return;
  }
  if (editingKey && e.key === 'Escape') {
    editingKey = null;
    render();
    return;
  }
  if (galLb) {
    if (e.key === 'Escape') { galLb = null; renderGalleryLightbox(); return; }
    if (e.key === 'ArrowLeft') { galLb.idx -= 1; renderGalleryLightbox(); return; }
    if (e.key === 'ArrowRight') { galLb.idx += 1; renderGalleryLightbox(); return; }
  }
  if (e.key === 'Escape' && themeDdOpen) { themeDdOpen = false; renderThemeSwitcher(); return; }
  if (e.key === 'Escape' && projModal) { closeProjectModal(); return; }
  if (e.key === 'Escape' && openMorePid) { openMorePid = null; render(); return; }
  if (e.key === 'Escape' && archModalOpen) { archModalOpen = false; render(); return; }

  if (e.altKey && e.key >= '1' && e.key <= '9') {
    const target = board.workspaces[Number(e.key) - 1];
    if (target) {
      e.preventDefault();
      uiPrefs.activeWorkspaceId = target.id;
      saveUiPrefs(uiPrefs);
      scrollerEl.scrollLeft = 0;
      render();
    }
    return;
  }

  if (e.key === '/' && !e.target.closest('input, textarea, [contenteditable]')) {
    e.preventDefault();
    setSearchOpen(true);
  }
});

// --- Delegated Click Handlers ---

document.addEventListener('click', async e => {
  if (e.target.closest('[data-open-new-project]')) {
    openNewProjectModal();
    return;
  }

  // Theme switcher
  if (e.target.closest('#themeDdBtn')) {
    themeDdOpen = !themeDdOpen;
    renderThemeSwitcher();
    return;
  }
  const pickTheme = e.target.closest('[data-pick-theme]');
  if (pickTheme) {
    themeDdOpen = false;
    applyTheme(pickTheme.dataset.pickTheme);
    renderMobile();
    return;
  }
  const pickThemeMob = e.target.closest('[data-pick-theme-mob]');
  if (pickThemeMob) {
    applyTheme(pickThemeMob.dataset.pickThemeMob);
    renderMobile();
    return;
  }
  if (themeDdOpen && !e.target.closest('#themeDdWrap')) {
    themeDdOpen = false;
    renderThemeSwitcher();
  }

  // Card disclosures & GitHub refresh
  const cardMore = e.target.closest('[data-toggle-card-more]');
  if (cardMore) {
    const k = cardMore.dataset.toggleCardMore;
    if (expandedMoreSet.has(k)) expandedMoreSet.delete(k);
    else expandedMoreSet.add(k);
    render();
    return;
  }
  const aiBtn = e.target.closest('[data-toggle-ai]');
  if (aiBtn) {
    const sid = aiBtn.dataset.toggleAi;
    if (expandedAiIds.has(sid)) expandedAiIds.delete(sid);
    else expandedAiIds.add(sid);
    render();
    return;
  }
  const ghRefBtn = e.target.closest('[data-refresh-gh]');
  if (ghRefBtn) {
    openMorePid = null;
    triggerGithubRefresh(ghRefBtn.dataset.refreshGh);
    return;
  }

  // Photos upload & lightbox
  const addPhotosBtn = e.target.closest('[data-add-photos]');
  if (addPhotosBtn) {
    openMorePid = null;
    photoUploadTargetSlug = addPhotosBtn.dataset.addPhotos;
    photoUploadInputEl?.click();
    return;
  }
  const openGal = e.target.closest('[data-open-gallery]');
  if (openGal) {
    const [slug, idxStr] = openGal.dataset.openGallery.split('|');
    galLb = { slug, idx: Number(idxStr) || 0 };
    renderGalleryLightbox();
    return;
  }
  if (e.target.closest('[data-close-gal-lb]') || e.target === galLightboxEl) {
    galLb = null;
    renderGalleryLightbox();
    return;
  }
  const stepGal = e.target.closest('[data-step-gal-lb]');
  if (stepGal && galLb) {
    galLb.idx += Number(stepGal.dataset.stepGalLb);
    renderGalleryLightbox();
    return;
  }
  const jumpGal = e.target.closest('[data-jump-gal-lb]');
  if (jumpGal && galLb) {
    galLb.idx = Number(jumpGal.dataset.jumpGalLb);
    renderGalleryLightbox();
    return;
  }
  const delPhoto = e.target.closest('[data-delete-gal-photo]');
  if (delPhoto) {
    const [slug, filename] = delPhoto.dataset.deleteGalPhoto.split('|');
    try {
      const updated = await api.deletePhoto(slug, filename);
      applyProjectUpdate(updated);
      if (!updated.photos?.length) galLb = null;
      render();
      showToast('Photo removed');
    } catch (err) {
      showToast(err.message, { isError: true });
    }
    return;
  }

  // Archive modal
  if (e.target.closest('[data-open-archive-modal]')) {
    sheetMode = null;
    archModalOpen = true;
    render();
    return;
  }
  if (e.target.closest('[data-close-arch-modal]') || e.target === archBackdropEl) {
    archModalOpen = false;
    render();
    return;
  }
  const archF = e.target.closest('[data-arch-filter]');
  if (archF) {
    archFilter = archF.dataset.archFilter;
    render();
    return;
  }
  const archPeek = e.target.closest('[data-arch-peek]');
  if (archPeek) {
    const slug = archPeek.dataset.archPeek;
    if (archPeekIds.has(slug)) {
      archPeekIds.delete(slug);
      render();
    } else {
      archPeekIds.add(slug);
      render();
      if (!archPeekCache.has(slug)) {
        try {
          const detail = await api.getProject(slug);
          archPeekCache.set(slug, detail);
          render();
        } catch (err) {
          showToast(err.message, { isError: true });
        }
      }
    }
    return;
  }
  const archRestore = e.target.closest('[data-arch-restore]');
  if (archRestore) {
    const slug = archRestore.dataset.archRestore;
    const ws = getActiveWorkspace(board, uiPrefs);
    try {
      await api.restoreProject(slug, ws?.id);
      archPeekIds.delete(slug);
      archPeekCache.delete(slug);
      await refreshBoardFromServer({ silent: true });
      render({ newlyOpenedId: slug });
      showToast('Project restored');
    } catch (err) {
      showToast(err.message, { isError: true });
    }
    return;
  }

  // Project Menu & Modal controls
  const moreBtn = e.target.closest('[data-toggle-more]');
  if (moreBtn) {
    e.stopPropagation();
    const slug = moreBtn.dataset.toggleMore;
    openMorePid = openMorePid === slug ? null : slug;
    render();
    return;
  }
  const openSettingsBtn = e.target.closest('[data-open-proj-settings]');
  if (openSettingsBtn) { openProjectSettingsModal(openSettingsBtn.dataset.openProjSettings); return; }
  const openFolderBtn = e.target.closest('[data-open-local-folder]');
  if (openFolderBtn) { openLocalFolderModal(openFolderBtn.dataset.openLocalFolder); return; }
  const triggerFolderBtn = e.target.closest('[data-trigger-local-folder]');
  if (triggerFolderBtn) { triggerLocalFolderShortcut(triggerFolderBtn.dataset.triggerLocalFolder); return; }
  const openArchConfirm = e.target.closest('[data-open-archive-confirm]');
  if (openArchConfirm) {
    const [slug, state] = openArchConfirm.dataset.openArchiveConfirm.split('|');
    openArchiveConfirmModal(slug, state);
    return;
  }
  if (e.target.closest('[data-close-proj-modal]') || e.target === projModalBackdropEl) {
    closeProjectModal();
    return;
  }
  if (e.target.closest('[data-clear-proj-cover]') && projModal?.mode === 'settings') {
    projModal.pendingCoverFile = null;
    projModal.clearCover = true;
    renderProjectModal();
    return;
  }
  const pickAccent = e.target.closest('[data-pick-proj-accent]');
  if (pickAccent && projModal?.draft) {
    projModal.draft.accent = pickAccent.dataset.pickProjAccent;
    renderProjectModal();
    return;
  }
  const wsChk = e.target.closest('[data-proj-ws-chk]');
  if (wsChk && projModal?.draft) {
    const wid = wsChk.dataset.projWsChk;
    const cur = new Set(projModal.draft.workspaceIds);
    if (wsChk.checked) cur.add(wid);
    else cur.delete(wid);
    projModal.draft.workspaceIds = [...cur];
    return;
  }
  if (e.target.closest('[data-clear-local-folder]') && projModal?.mode === 'local-folder') {
    delete localPaths[projModal.slug];
    closeProjectModal();
    saveLocalPaths(localPaths);
    render();
    return;
  }
  if (openMorePid && !e.target.closest('.col-more-wrap')) {
    openMorePid = null;
    render();
  }

  // Phone controls
  const focusBtn = e.target.closest('[data-focus-alone]');
  if (focusBtn) { e.stopPropagation(); enterSolo(focusBtn.dataset.focusAlone); return; }
  if (e.target.closest('[data-exit-solo]')) { exitSolo(); return; }
  const soloShelve = e.target.closest('[data-solo-shelve]');
  if (soloShelve) {
    const slug = soloShelve.dataset.soloShelve;
    const ws = getActiveWorkspace(board, uiPrefs);
    if (ws && !ws.shelved.includes(slug)) ws.shelved.push(slug);
    soloProjectId = null;
    render();
    try {
      await api.shelveProject(ws.id, slug);
      saveCachedBoard(board);
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }
  const ovHdr = e.target.closest('[data-toggle-ov-todos]');
  if (ovHdr && !e.target.closest('button')) {
    const slug = ovHdr.dataset.toggleOvTodos;
    if (todosOpenIds.has(slug)) todosOpenIds.delete(slug);
    else todosOpenIds.add(slug);
    renderMobile();
    return;
  }
  if (e.target.closest('#btnToggleAllTodos')) {
    const { openProjects } = getWorkspaceLists(board, uiPrefs);
    const allOpen = openProjects.every(p => todosOpenIds.has(p.slug));
    if (allOpen) todosOpenIds.clear();
    else openProjects.forEach(p => todosOpenIds.add(p.slug));
    renderMobile();
    return;
  }
  const shBtn = e.target.closest('[data-mob-sheet]');
  if (shBtn) {
    sheetMode = sheetMode === shBtn.dataset.mobSheet ? null : shBtn.dataset.mobSheet;
    renderMobile();
    return;
  }
  if (e.target.closest('[data-close-sheet]') || e.target === sheetBackdropEl) {
    sheetMode = null;
    renderMobile();
    return;
  }
  const pickWs = e.target.closest('[data-pick-ws]');
  if (pickWs) {
    uiPrefs.activeWorkspaceId = pickWs.dataset.pickWs;
    saveUiPrefs(uiPrefs);
    sheetMode = null;
    soloProjectId = null;
    render();
    return;
  }
  const unshelve = e.target.closest('[data-unshelve-mob]');
  if (unshelve) {
    const slug = unshelve.dataset.unshelveMob;
    const ws = getActiveWorkspace(board, uiPrefs);
    if (ws) ws.shelved = (ws.shelved || []).filter(s => s !== slug);
    sheetMode = null;
    render();
    try {
      await api.openProject(ws.id, slug);
      saveCachedBoard(board);
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }
  if (e.target.closest('[data-toggle-mob-search]')) {
    mobSearchOpen = !mobSearchOpen;
    renderMobile();
    if (mobSearchOpen) setTimeout(() => document.getElementById('mobSearchInput')?.focus(), 20);
    return;
  }
  if (e.target.closest('[data-close-mob-search]')) {
    mobSearchOpen = false;
    mobQuery = '';
    renderMobile();
    return;
  }

  // Desktop board controls
  const ws = getActiveWorkspace(board, uiPrefs);
  const mmJump = e.target.closest('[data-mm-jump]');
  if (mmJump) {
    document.getElementById(`col-${mmJump.dataset.mmJump}`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    return;
  }
  if (e.target.closest('#resizeDdBtn')) {
    ddOpen = !ddOpen;
    resizeDdMenu.classList.toggle('open', ddOpen);
    return;
  }
  const ddv = e.target.closest('[data-dd-variant]');
  if (ddv) {
    ddOpen = false;
    resizeDdMenu.classList.remove('open');
    applyQuickResize(ddv.dataset.ddVariant);
    return;
  }
  if (ddOpen && !e.target.closest('#resizeDdWrap')) {
    ddOpen = false;
    resizeDdMenu.classList.remove('open');
  }

  const sw = e.target.closest('[data-switch-ws]');
  if (sw) {
    uiPrefs.activeWorkspaceId = sw.dataset.switchWs;
    saveUiPrefs(uiPrefs);
    popMode = null;
    scrollerEl.scrollLeft = 0;
    render();
    return;
  }
  if (e.target.closest('[data-ws-manage]')) {
    popMode = popMode === 'manage' ? null : 'manage';
    renderWorkspacePopover();
    return;
  }
  if (e.target.closest('[data-ws-new]')) {
    popMode = popMode === 'create' ? null : 'create';
    renderWorkspacePopover();
    return;
  }
  if (e.target.closest('[data-close-pop]')) {
    popMode = null;
    renderWorkspacePopover();
    return;
  }

  const toggleMember = e.target.closest('[data-ws-toggle-proj]');
  if (toggleMember && ws) {
    const slug = toggleMember.dataset.wsToggleProj;
    if (toggleMember.checked) {
      if (!ws.projects.includes(slug)) ws.projects.push(slug);
      ws.shelved = (ws.shelved || []).filter(s => s !== slug);
    } else {
      ws.projects = ws.projects.filter(s => s !== slug);
      ws.shelved = (ws.shelved || []).filter(s => s !== slug);
    }
    render();
    persistWorkspaceOrder(ws);
    return;
  }

  const delWs = e.target.closest('[data-delete-ws]');
  if (delWs) {
    const wid = delWs.dataset.deleteWs;
    try {
      await api.deleteWorkspace(wid);
      popMode = null;
      await refreshBoardFromServer({ silent: true });
      showToast('Workspace deleted');
    } catch (err) {
      showToast(err.message, { isError: true });
    }
    return;
  }

  if (e.target.closest('[data-create-ws-confirm]')) {
    const name = document.getElementById('newWsName')?.value.trim();
    if (!name) return;
    const shortVal = document.getElementById('newWsShort')?.value.trim();
    try {
      const created = await api.createWorkspace({ name, short: shortVal || undefined });
      uiPrefs.activeWorkspaceId = created.id;
      saveUiPrefs(uiPrefs);
      popMode = null;
      await refreshBoardFromServer({ silent: true });
      showToast(`Created workspace ${created.name}`);
    } catch (err) {
      showToast(err.message, { isError: true });
    }
    return;
  }

  if (e.target.closest('[data-toggle-shelf-width]')) {
    uiPrefs.shelfWide = !uiPrefs.shelfWide;
    saveUiPrefs(uiPrefs);
    render();
    return;
  }

  const openBtn = e.target.closest('[data-open-proj]');
  if (openBtn && ws) {
    const slug = openBtn.dataset.openProj;
    ws.shelved = (ws.shelved || []).filter(s => s !== slug);
    render({ newlyOpenedId: slug });
    try {
      await api.openProject(ws.id, slug);
      saveCachedBoard(board);
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }

  const shelveBtn = e.target.closest('[data-shelve]');
  if (shelveBtn && ws) {
    const slug = shelveBtn.dataset.shelve;
    ws.shelved = ws.shelved || [];
    if (!ws.shelved.includes(slug)) ws.shelved.push(slug);
    render();
    try {
      await api.shelveProject(ws.id, slug);
      saveCachedBoard(board);
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }

  const colStep = e.target.closest('[data-col-step]');
  if (colStep && ws) {
    const [slug, dirStr] = colStep.dataset.colStep.split('|');
    const { openProjects } = getWorkspaceLists(board, uiPrefs);
    const idx = openProjects.findIndex(p => p.slug === slug);
    const other = openProjects[idx + Number(dirStr)];
    if (other) {
      const a = ws.projects.indexOf(slug);
      const b = ws.projects.indexOf(other.slug);
      [ws.projects[a], ws.projects[b]] = [ws.projects[b], ws.projects[a]];
      render();
      persistWorkspaceOrder(ws);
    }
    return;
  }

  // Checkbox toggle (desktop card, phone overview, phone Focus Alone)
  const check = e.target.closest('[data-md-check]');
  if (check) {
    const [slug, filename, lineStr] = check.dataset.mdCheck.split('|');
    const lineIdx = Number(lineStr);
    const p = board.projects[slug];
    const card = p?.cards?.find(c => c.type === 'file' && c.file === filename);
    if (card) card.content = toggleCheckboxLine(card.content, lineIdx);
    render();
    try {
      const updated = await api.toggleTodo(slug, lineIdx, filename);
      applyProjectUpdate(updated);
      render();
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }

  // Start checklist (+☑) on text card
  const initTodo = e.target.closest('[data-init-todo-card]');
  if (initTodo) {
    const [slug, cardId] = initTodo.dataset.initTodoCard.split('|');
    const p = board.projects[slug];
    const card = p?.cards?.find(c => c.id === cardId);
    const filename = card?.file || 'notes.txt';
    if (card) card.content = appendTodoLine(card.content, 'First todo');
    render();
    try {
      const updated = await api.addTodo(slug, 'First todo', filename);
      applyProjectUpdate(updated);
      render();
      const formKey = `${slug}|${filename}`;
      rowEl.querySelector(`[data-add-todo-card="${CSS.escape(formKey)}"] .todo-add-input`)?.focus();
    } catch (err) {
      showToast(err.message, { isError: true });
      refreshBoardFromServer({ silent: true });
    }
    return;
  }

  // Card step up / down within project column
  const cardStep = e.target.closest('[data-card-step]');
  if (cardStep) {
    const [slug, cid, dirStr] = cardStep.dataset.cardStep.split('|');
    const p = board.projects[slug];
    if (p) {
      const visible = (p.cards || []).filter(card => {
        if (card.type === 'commits') return Boolean(p.github);
        if (card.type === 'prs') return Boolean(p.github && p.githubFeed?.prs?.length);
        if (card.type === 'issues') return Boolean(p.github && p.githubFeed?.issues?.length);
        if (card.type === 'ai') return Boolean(p.aiSessions?.length);
        if (card.type === 'gallery') return Boolean(p.photos?.length);
        return card.type === 'file';
      });
      const vIdx = visible.findIndex(c => c.id === cid);
      const other = visible[vIdx + Number(dirStr)];
      if (other) {
        const i = p.cards.findIndex(c => c.id === cid);
        const j = p.cards.findIndex(c => c.id === other.id);
        if (i >= 0 && j >= 0) {
          [p.cards[i], p.cards[j]] = [p.cards[j], p.cards[i]];
          render();
          persistCardOrder(p);
        }
      }
    }
    return;
  }

  // Inline text card editor
  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) { editingKey = editBtn.dataset.edit; render(); return; }
  if (e.target.closest('[data-cancel-edit]')) { editingKey = null; render(); return; }
  const saveBtn = e.target.closest('[data-save-edit]');
  if (saveBtn) {
    await saveOpenTextEditor(saveBtn.dataset.saveEdit);
    return;
  }

  const img = e.target.closest('.snip-html img, .md-img');
  if (img) {
    singleLightboxImgEl.src = img.src;
    singleLightboxEl.classList.add('open');
  }
});

singleLightboxEl.addEventListener('click', () => singleLightboxEl.classList.remove('open'));

// --- Startup Bootstrap ---

async function bootstrap() {
  render();
  try {
    const status = await api.authStatus();
    authRequired = Boolean(status.authRequired);
    isAuthenticated = Boolean(status.authenticated);
    if (btnLogoutEl) btnLogoutEl.hidden = !authRequired;

    if (authRequired && !isAuthenticated) {
      await clearCachedBoard();
      setAuthGateOpen(true);
      return;
    }

    // Hydrate immediately from IndexedDB for zero-RTT rendering on slow mobile networks,
    // then refresh live state from disk in the background.
    const cached = await loadCachedBoard();
    if (cached) {
      board = normalizeSnapshot(cached);
      render();
    }
    await refreshBoardFromServer({ silent: Boolean(cached) });
  } catch {
    // Offline fallback: render cached board if available.
    const cached = await loadCachedBoard();
    if (cached) {
      board = normalizeSnapshot(cached);
      setSyncStatus('Offline (cached)', 'error');
      render();
    } else {
      setSyncStatus('Server unreachable', 'error');
    }
  }
}

bootstrap();
