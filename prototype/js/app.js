// Main interactive controller for the ProjectBoard reference prototype (desktop & phone).

import { THEMES, PROJECT_ACCENTS, COVER_PRESETS, RESIZE_ICONS, ICONS } from './data.js';
import {
  THEME_STORAGE_KEY, resolveThemeId, loadTheme, saveTheme,
  LOCAL_PATHS_STORAGE_KEY, loadLocalPaths, saveLocalPaths, resetLocalPaths,
  uid, loadState, saveState, resetState,
  getActiveWorkspace, getWorkspaceLists,
  firstLinePreview, countOpenTodos,
  toggleMarkdownCheckbox, appendTodoToMarkdown, addTodoToProject,
  sanitizeSlug, getProjectGithubRepo, updateProjectSettings,
  archiveProject, restoreArchivedProject, moveCard, projectMatches
} from './state.js';
import {
  escapeHtml, renderSnippet, renderPhoneTodosTrayHtml,
  renderSearchGhostHtml, renderUnifiedCardStackHtml
} from './render.js';

if (window.self !== window.top) {
  document.documentElement.classList.add('in-sim-iframe');
}

let appState = loadState();
let localPaths = loadLocalPaths();
let activeTheme = loadTheme();
let themeDdOpen = false;
let shelfWide = false;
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

const expandedMoreSet = new Set();
const expandedAiIds = new Set();

let archModalOpen = false;
let archFilter = 'all';
const archPeekIds = new Set();

let galLb = null;

// Phone view state
const todosOpenIds = new Set();
let soloProjectId = null;
let savedScrollY = 0;
let mobSearchOpen = false;
let mobQuery = '';
let sheetMode = null;

// DOM references
const themeDdWrapEl = document.getElementById('themeDdWrap');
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

resizeDdBtn.innerHTML = `${RESIZE_ICONS.equal}<span>▾</span>`;
resizeDdMenu.innerHTML = `
  <button class="resize-dd-item" type="button" data-dd-variant="fit">${RESIZE_ICONS.fit} Fit to Screen</button>
  <button class="resize-dd-item" type="button" data-dd-variant="equal">${RESIZE_ICONS.equal} Equalize (340px)</button>
  <button class="resize-dd-item" type="button" data-dd-variant="compact">${RESIZE_ICONS.compact} Compact (235px)</button>
  <button class="resize-dd-item" type="button" data-dd-variant="wide">${RESIZE_ICONS.wide} Wide (445px)</button>
`;
searchBtnEl.innerHTML = ICONS.search;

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

function applyTheme(themeId, { persist = true, syncFrame = true } = {}) {
  activeTheme = resolveThemeId(themeId);
  document.documentElement.dataset.theme = activeTheme;
  if (persist) saveTheme(activeTheme);
  renderThemeSwitcher();

  // Keep the desktop Phone Preview iframe visually in sync when open.
  if (syncFrame) {
    try {
      const frame = document.getElementById('phoneSimFrame');
      if (frame?.contentDocument?.documentElement) {
        frame.contentDocument.documentElement.dataset.theme = activeTheme;
      }
    } catch {
      // Ignore cross-origin frame access if hosted differently.
    }
  }
}

// Mirror theme switches and per-device local path edits across open tabs and Phone Preview iframe.
window.addEventListener('storage', ev => {
  if (ev.key === THEME_STORAGE_KEY && ev.newValue) {
    applyTheme(ev.newValue, { persist: false, syncFrame: false });
    if (sheetMode === 'ws' || sheetMode === 'theme') renderMobile();
  } else if (ev.key === LOCAL_PATHS_STORAGE_KEY) {
    localPaths = loadLocalPaths();
    render();
  }
});

applyTheme(activeTheme, { persist: false, syncFrame: false });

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

function renderArchiveModal(archivedProjects) {
  archBackdropEl.classList.toggle('open', archModalOpen);
  if (!archModalOpen) {
    archBackdropEl.innerHTML = '';
    return;
  }
  const finCount = archivedProjects.filter(p => p.archive?.status === 'finished').length;
  const canCount = archivedProjects.filter(p => p.archive?.status === 'cancelled').length;
  const filtered = archivedProjects.filter(p => archFilter === 'all' || p.archive?.status === archFilter);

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
              const st = p.archive.status;
              const peek = archPeekIds.has(p.id);
              const mdCards = (p.cards || []).filter(c => !c.kind);
              return `
                <div class="arch-item ${peek ? 'peek-open' : ''}">
                  <div class="arch-item-main">
                    ${p.cover ? `<img class="arch-thumb" src="${escapeHtml(p.cover)}" alt="">` : '<span class="arch-thumb spine-thumb-empty"></span>'}
                    <div class="arch-info">
                      <div class="arch-title-row">
                        <span class="arch-name">${escapeHtml(p.name)}</span>
                        <span class="arch-badge ${st}">${st === 'finished' ? '✓ Finished' : '✕ Cancelled'}</span>
                        <span class="arch-date">${escapeHtml(p.archive.closedAt || '')}</span>
                      </div>
                      <div class="arch-outcome">${escapeHtml(p.archive.outcome || '')}</div>
                    </div>
                    <div class="arch-actions">
                      <button class="st-btn" type="button" data-arch-peek="${p.id}">${peek ? 'Hide' : 'Peek'}</button>
                      <button class="st-btn" type="button" data-arch-restore="${p.id}" title="Restore project onto active board">↩ Restore</button>
                    </div>
                  </div>
                  <div class="arch-peek-cards">
                    ${mdCards.map(c => `<div class="snip-card">${renderSnippet(c, p.id)}</div>`).join('')}
                  </div>
                </div>
              `;
            }).join('')}
      </div>
    </div>
  `;
}

function renderGalleryLightbox() {
  const p = galLb ? appState.projects[galLb.pid] : null;
  const photos = p?.gallery?.photos || [];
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
      <span>${escapeHtml(p.name)} · ${idx + 1} / ${photos.length}</span>
      <button class="st-btn" type="button" data-close-gal-lb>✕ Close</button>
    </div>
    <div class="gal-lb-stage">
      <button class="gal-lb-nav" type="button" data-step-gal-lb="-1" aria-label="Previous photo">‹</button>
      <img class="gal-lb-img" src="${escapeHtml(cur.src)}" alt="${escapeHtml(cur.label)}">
      <button class="gal-lb-nav" type="button" data-step-gal-lb="1" aria-label="Next photo">›</button>
    </div>
    <div class="gal-lb-caption"><strong>${escapeHtml(cur.label)}:</strong> ${escapeHtml(cur.caption)}</div>
    <div class="gal-lb-thumbs">
      ${photos.map((ph, i) => `
        <img class="gal-lb-thumb ${i === idx ? 'active' : ''}" src="${escapeHtml(ph.src)}" alt="${escapeHtml(ph.label)}" data-jump-gal-lb="${i}">
      `).join('')}
    </div>
  `;
}

function renderWorkspacesRail(archivedProjects) {
  const activeWs = getActiveWorkspace(appState);
  wsRailEl.innerHTML = `
    ${appState.workspaces.map((w, i) => {
      const liveCount = (w.projectIds || []).filter(id => appState.projects[id] && !appState.projects[id].archive).length;
      return `
        <div class="ws-item ${w.id === activeWs.id ? 'active' : ''}" data-ws-drop="${w.id}">
          <span class="ws-pill" style="--ws-accent:${w.accent}"></span>
          <button class="ws-btn" type="button" style="--ws-accent:${w.accent}" data-switch-ws="${w.id}"
                  title="${escapeHtml(w.name)} (${liveCount} active projects) · Alt+${i + 1}">
            <span>${escapeHtml(w.short)}</span>
            <span class="ws-count-dot">${liveCount}</span>
          </button>
        </div>
      `;
    }).join('')}
    <div class="ws-sep"></div>
    <button class="ws-util-btn" type="button" data-ws-manage title="Manage projects in ${escapeHtml(activeWs.name)}">⊞</button>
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
    item.addEventListener('drop', e => {
      item.classList.remove('drag-target');
      if (!draggedColId) return;
      e.preventDefault();
      const targetWs = appState.workspaces.find(w => w.id === wsId);
      if (targetWs && !targetWs.projectIds.includes(draggedColId)) {
        targetWs.projectIds.push(draggedColId);
        targetWs.widths[draggedColId] = 340;
        saveState(appState);
        render();
      }
    });
  });
}

function renderWorkspacePopover() {
  const ws = getActiveWorkspace(appState);
  wsPopoverEl.classList.toggle('open', !!popMode);
  if (!popMode) {
    wsPopoverEl.innerHTML = '';
    return;
  }

  if (popMode === 'manage') {
    const liveProjects = Object.values(appState.projects).filter(p => !p.archive);
    wsPopoverEl.innerHTML = `
      <div class="ws-pop-title">
        <span>${escapeHtml(ws.name)} · Projects</span>
        <button class="tool-ico" type="button" data-close-pop>✕</button>
      </div>
      <div class="ws-proj-checks">
        ${liveProjects.map(p => `
          <label class="ws-chk-row">
            <input type="checkbox" ${ws.projectIds.includes(p.id) ? 'checked' : ''} data-ws-toggle-proj="${p.id}">
            <span class="ws-chk-dot" style="background:${p.accent}"></span>
            <span>${escapeHtml(p.name)}</span>
          </label>
        `).join('')}
      </div>
      <div class="ws-pop-foot">
        <button class="st-btn" type="button" data-new-project-in-ws>+ New Project</button>
        <button class="st-btn is-active" type="button" data-close-pop>Done</button>
      </div>
    `;
  } else {
    wsPopoverEl.innerHTML = `
      <div class="ws-pop-title">
        <span>New Workspace</span>
        <button class="tool-ico" type="button" data-close-pop>✕</button>
      </div>
      <input id="newWsName" class="field-input" type="text" placeholder="Name (e.g. Research)">
      <input id="newWsShort" class="field-input" type="text" maxlength="4" placeholder="Short label (e.g. R&D)">
      <div class="ws-pop-actions">
        <button class="st-btn" type="button" data-close-pop>Cancel</button>
        <button class="st-btn is-active" type="button" data-create-ws-confirm>Create</button>
      </div>
    `;
    setTimeout(() => document.getElementById('newWsName')?.focus(), 20);
  }
}

function renderMinimap() {
  const { ws, openProjects } = getWorkspaceLists(appState);
  const term = searchQuery.trim().toLowerCase();
  const totalW = openProjects.reduce((s, p) => s + (ws.widths?.[p.id] || 340) + 14, 0) || 1;

  minimapSegsEl.innerHTML = openProjects.map(p => {
    const w = (ws.widths?.[p.id] || 340) + 14;
    const pct = (w / totalW) * 100;
    const hit = term.length > 0 && projectMatches(p, term);
    return `
      <div class="mm-seg ${hit ? 'mm-hit' : ''}" style="--accent:${p.accent}; width:${pct.toFixed(3)}%;" data-mm-jump="${p.id}" title="${escapeHtml(p.name)}">
        <i class="mm-dot"></i>
        <span class="mm-name">${escapeHtml(p.name)}</span>
      </div>
    `;
  }).join('');
  requestAnimationFrame(syncLens);
}

function renderShelf(shelvedProjects) {
  shelfEl.classList.toggle('is-wide', shelfWide);
  shelfEl.innerHTML = `
    <div class="shelf-top">
      <span class="shelf-heading">Shelf (${shelvedProjects.length})</span>
      <button class="shelf-width-btn" type="button" data-toggle-shelf-width title="${shelfWide ? 'Narrow Shelf' : 'Widen Shelf'}">
        ${shelfWide ? '⇥' : '⇤'}
      </button>
    </div>
    <div class="shelf-spines">
      ${shelvedProjects.length === 0 ? `<span class="shelf-empty-v">Empty</span>` : shelvedProjects.map(p => `
        <button class="spine-btn" type="button" style="--accent:${p.accent}" data-open-proj="${p.id}" title="Open ${escapeHtml(p.name)}">
          ${p.cover ? `<img class="spine-thumb" src="${escapeHtml(p.cover)}" alt="">` : '<span class="spine-thumb spine-thumb-empty"></span>'}
          <span class="spine-text">${escapeHtml(p.name)}</span>
        </button>
      `).join('')}
    </div>
    <div class="shelf-wide-list">
      <div class="shelf-hint">Click <strong>← Open</strong> (or click any narrow spine) to bring a project onto the board.</div>
      ${shelvedProjects.map(p => `
        <div class="shelf-card" draggable="true" data-shelf-drag="${p.id}" style="--accent:${p.accent}">
          ${p.cover ? `<img class="shelf-card-thumb" src="${escapeHtml(p.cover)}" alt="">` : '<span class="shelf-card-thumb spine-thumb-empty"></span>'}
          <div class="shelf-card-body">
            <div class="shelf-card-top">
              <span class="shelf-card-name">${escapeHtml(p.name)}</span>
              <button class="col-hdr-btn" type="button" data-open-proj="${p.id}">← Open</button>
            </div>
            <div class="shelf-card-note">${escapeHtml(p.shelfNote || '')}</div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderProjectMoreMenuItemsHtml(p, { isMobile = false } = {}) {
  const hasLocal = !!localPaths[p.id]?.path;
  return `
    <button class="col-more-item" type="button" data-open-proj-settings="${p.id}">
      ${ICONS.settings}
      <span>Project settings...</span>
    </button>
    ${!isMobile ? `
      <button class="col-more-item desktop-only" type="button" data-open-local-folder="${p.id}">
        ${ICONS.folder}
        <span>Local folder...</span>
        ${hasLocal ? '<span class="col-more-meta">● set</span>' : ''}
      </button>
    ` : ''}
    <div class="col-more-sep"></div>
    <button class="col-more-item fin" type="button" data-open-archive-confirm="${p.id}|finished">✓ Archive as Finished...</button>
    <button class="col-more-item can" type="button" data-open-archive-confirm="${p.id}|cancelled">✕ Archive as Cancelled...</button>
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

function triggerLocalFolderShortcut(pid) {
  const entry = localPaths[pid];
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
  copiedFolderPid = pid;
  clearTimeout(copiedFolderTimer);
  render();
  copiedFolderTimer = setTimeout(() => {
    copiedFolderPid = null;
    render();
  }, 1300);
}

// Downscales uploaded cover images on canvas before persisting so multi-megabyte photos
// do not exceed browser localStorage's ~5MB quota in the standalone prototype.
function downscaleImageFileToDataUrl(file, maxWidth = 880) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const scale = Math.min(1, maxWidth / Math.max(1, img.width));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL('image/jpeg', 0.84));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

function openProjectSettingsModal(pid) {
  const p = appState.projects[pid];
  if (!p) return;
  openMorePid = null;
  projModal = {
    mode: 'settings',
    pid,
    error: '',
    draft: {
      name: p.name,
      slug: p.id,
      accent: p.accent || PROJECT_ACCENTS[0].hex,
      cover: p.cover || '',
      showUrlInput: Boolean(p.cover && !p.cover.startsWith('data:') && !COVER_PRESETS.some(pr => pr.src === p.cover)),
      githubRepo: getProjectGithubRepo(p),
      shelfNote: p.shelfNote || '',
      workspaceIds: appState.workspaces.filter(w => (w.projectIds || []).includes(pid)).map(w => w.id)
    }
  };
  render();
  setTimeout(() => document.getElementById('projNameInp')?.focus(), 20);
}

function openLocalFolderModal(pid) {
  const p = appState.projects[pid];
  if (!p) return;
  openMorePid = null;
  const existing = localPaths[pid] || {};
  projModal = {
    mode: 'local-folder',
    pid,
    path: existing.path || '',
    action: existing.action || 'copy',
    customUri: existing.customUri || 'cursor://file{path}'
  };
  render();
  setTimeout(() => document.getElementById('localFolderPathInp')?.focus(), 20);
}

function openArchiveConfirmModal(pid, status) {
  const p = appState.projects[pid];
  if (!p) return;
  openMorePid = null;
  projModal = {
    mode: 'archive',
    pid,
    status,
    outcome: ''
  };
  render();
  setTimeout(() => document.getElementById('archOutcomeInp')?.focus(), 20);
}

function renderProjectModal() {
  const p = projModal ? appState.projects[projModal.pid] : null;
  if (!projModal || !p) {
    projModalBackdropEl.classList.remove('open');
    projModalBackdropEl.innerHTML = '';
    return;
  }

  projModalBackdropEl.classList.add('open');

  if (projModal.mode === 'settings') {
    const d = projModal.draft;
    const isPresetAccent = PROJECT_ACCENTS.some(a => a.hex.toLowerCase() === String(d.accent).toLowerCase());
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
            ${d.cover ? `<img id="projCoverPreviewImg" src="${escapeHtml(d.cover)}" alt="">` : ''}
            <div class="proj-cover-preview-label">
              <span id="projPreviewTitle">${escapeHtml(d.name || 'Untitled Project')}</span>
              <span class="col-age">${escapeHtml(d.slug || p.id)}</span>
            </div>
          </div>

          <div class="proj-cover-controls">
            <span class="proj-label">Cover picture</span>
            <div class="proj-cover-btns">
              <label class="st-btn proj-file-label">
                <span>Upload image...</span>
                <input class="proj-file-input" id="projCoverFileInp" type="file" accept="image/*">
              </label>
              <button class="st-btn ${d.showUrlInput ? 'is-active' : ''}" type="button" data-toggle-cover-url>Image URL...</button>
              ${d.cover ? `<button class="st-btn" type="button" data-clear-proj-cover>Clear cover</button>` : ''}
            </div>
            ${d.showUrlInput ? `
              <input class="field-input" id="projCoverUrlInp" type="text" value="${escapeHtml(d.cover.startsWith('data:') ? '' : d.cover)}" placeholder="https://... or assets/cover.jpg">
            ` : ''}
            <div class="proj-cover-presets" aria-label="Cover presets">
              ${COVER_PRESETS.map(pr => `
                <button class="proj-preset-btn ${d.cover === pr.src ? 'is-active' : ''}" type="button" data-pick-cover-preset="${escapeHtml(pr.src)}" title="${escapeHtml(pr.label)} cover">
                  <img src="${escapeHtml(pr.src)}" alt="${escapeHtml(pr.label)}">
                </button>
              `).join('')}
            </div>
          </div>

          <div class="proj-grid-2">
            <div class="proj-field">
              <label class="proj-label" for="projNameInp">Name</label>
              <input class="field-input" id="projNameInp" type="text" value="${escapeHtml(d.name)}" placeholder="Project title" required>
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
              <label class="proj-label" for="projGithubInp">GitHub repository</label>
              <input class="field-input" id="projGithubInp" type="text" value="${escapeHtml(d.githubRepo)}" placeholder="owner/repo (optional)">
            </div>
            <div class="proj-field">
              <label class="proj-label" for="projShelfNoteInp">Shelf note</label>
              <input class="field-input" id="projShelfNoteInp" type="text" value="${escapeHtml(d.shelfNote)}" placeholder="1-line note when shelved">
            </div>
          </div>

          <div class="proj-field">
            <span class="proj-label">Workspaces</span>
            <div class="proj-ws-pills">
              ${appState.workspaces.map(w => `
                <label class="proj-ws-pill">
                  <input type="checkbox" value="${escapeHtml(w.id)}" data-proj-ws-chk="${escapeHtml(w.id)}" ${d.workspaceIds.includes(w.id) ? 'checked' : ''}>
                  <span class="ws-chk-dot" style="background:${w.accent}"></span>
                  <span>${escapeHtml(w.short)} · ${escapeHtml(w.name)}</span>
                </label>
              `).join('')}
            </div>
          </div>

          <div class="proj-error ${projModal.error ? 'is-visible' : ''}" id="projModalError">${escapeHtml(projModal.error || '')}</div>
        </div>
        <div class="proj-modal-foot">
          <span class="proj-hint">Editable here or via PATCH /api/projects/${escapeHtml(p.id)}</span>
          <div class="proj-modal-foot-right">
            <button class="st-btn" type="button" data-close-proj-modal>Cancel</button>
            <button class="st-btn is-active" type="submit">Save</button>
          </div>
        </div>
      </form>
    `;

    document.getElementById('projNameInp')?.addEventListener('input', ev => {
      d.name = ev.target.value;
      const tEl = document.getElementById('projPreviewTitle');
      if (tEl) tEl.textContent = d.name || 'Untitled Project';
    });
    document.getElementById('projSlugInp')?.addEventListener('input', ev => {
      d.slug = ev.target.value;
    });
    document.getElementById('projGithubInp')?.addEventListener('input', ev => {
      d.githubRepo = ev.target.value;
    });
    document.getElementById('projShelfNoteInp')?.addEventListener('input', ev => {
      d.shelfNote = ev.target.value;
    });
    document.getElementById('projCoverUrlInp')?.addEventListener('input', ev => {
      d.cover = ev.target.value.trim();
      const prevEl = document.getElementById('projCoverPreview');
      if (prevEl) {
        const existingImg = document.getElementById('projCoverPreviewImg');
        if (d.cover) {
          if (existingImg) existingImg.src = d.cover;
          else prevEl.insertAdjacentHTML('afterbegin', `<img id="projCoverPreviewImg" src="${escapeHtml(d.cover)}" alt="">`);
        } else if (existingImg) {
          existingImg.remove();
        }
      }
    });
    document.getElementById('projCustomAccentInp')?.addEventListener('input', ev => {
      d.accent = ev.target.value;
      renderProjectModal();
    });
    document.getElementById('projCoverFileInp')?.addEventListener('change', async ev => {
      const file = ev.target.files?.[0];
      if (!file) return;
      try {
        d.cover = await downscaleImageFileToDataUrl(file);
        d.showUrlInput = false;
        projModal.error = '';
        renderProjectModal();
      } catch (err) {
        projModal.error = err?.message || 'Could not load image.';
        renderProjectModal();
      }
    });
    return;
  }

  if (projModal.mode === 'local-folder') {
    const hasSaved = !!localPaths[p.id]?.path;
    projModalBackdropEl.innerHTML = `
      <form class="proj-modal is-compact" data-local-folder-form role="dialog" aria-label="Local folder on this device">
        <div class="proj-modal-head">
          <div class="proj-modal-title">
            ${ICONS.folder}
            <span>Local folder · ${escapeHtml(p.name)}</span>
          </div>
          <button class="tool-ico" type="button" data-close-proj-modal aria-label="Close">✕</button>
        </div>
        <div class="proj-modal-body">
          <div class="proj-field">
            <label class="proj-label" for="localFolderPathInp">Folder path on this device</label>
            <input class="field-input" id="localFolderPathInp" type="text" value="${escapeHtml(projModal.path)}" placeholder="e.g. D:\\PROJECTS\\${escapeHtml(p.id)} or /d/PROJECTS/${escapeHtml(p.id)}">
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

    document.getElementById('localFolderPathInp')?.addEventListener('input', ev => {
      projModal.path = ev.target.value;
    });
    document.getElementById('localFolderActionSel')?.addEventListener('change', ev => {
      projModal.action = ev.target.value;
      renderProjectModal();
    });
    document.getElementById('localFolderUriInp')?.addEventListener('input', ev => {
      projModal.customUri = ev.target.value;
    });
    return;
  }

  if (projModal.mode === 'archive') {
    const isFin = projModal.status === 'finished';
    const fallback = firstLinePreview(p) || p.shelfNote || (isFin ? 'Completed.' : 'Cancelled.');
    projModalBackdropEl.innerHTML = `
      <form class="proj-modal is-compact" data-archive-confirm-form role="dialog" aria-label="Archive Project">
        <div class="proj-modal-head">
          <div class="proj-modal-title">
            <span>${isFin ? '✓ Archive as Finished' : '✕ Archive as Cancelled'} · ${escapeHtml(p.name)}</span>
          </div>
          <button class="tool-ico" type="button" data-close-proj-modal aria-label="Close">✕</button>
        </div>
        <div class="proj-modal-body">
          <div class="proj-field">
            <label class="proj-label" for="archOutcomeInp">${isFin ? 'Outcome summary (optional)' : 'Reason / summary (optional)'}</label>
            <input class="field-input" id="archOutcomeInp" type="text" value="${escapeHtml(projModal.outcome)}" placeholder="${escapeHtml(fallback)}">
            <span class="proj-hint">Moves ${escapeHtml(p.name)} out of active workspaces and the Shelf into Archive (restorable anytime).</span>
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

    document.getElementById('archOutcomeInp')?.addEventListener('input', ev => {
      projModal.outcome = ev.target.value;
    });
  }
}

function enterSolo(pid) {
  if (!appState.projects[pid]) return;
  savedScrollY = window.scrollY;
  soloProjectId = pid;
  try { history.pushState({ solo: pid }, ''); } catch {}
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
  const { ws, openProjects, shelvedProjects, archivedProjects } = getWorkspaceLists(appState);
  const term = mobQuery.trim().toLowerCase();

  // Focus Alone: single project full-screen view
  if (soloProjectId && appState.projects[soloProjectId] && !appState.projects[soloProjectId].archive) {
    const p = appState.projects[soloProjectId];
    mobShellEl.innerHTML = `
      <article class="solo-frame" style="--accent:${p.accent}">
        <div class="solo-cover">
          ${p.cover ? `<img src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.name)}">` : ''}
          <div class="solo-cover-bottom">
            <h2 class="solo-title">${escapeHtml(p.name)}</h2>
            <span class="col-age">${escapeHtml(p.updated)}</span>
          </div>
        </div>
        <div class="col-cards">
          ${renderUnifiedCardStackHtml(p, { term, editingKey, expandedMoreSet, expandedAiIds })}
        </div>
      </article>
    `;

    mobBarEl.innerHTML = `
      <button class="mbtn active" type="button" data-exit-solo>← Back</button>
      <div class="mob-bar-right">
        <div class="col-more-wrap">
          <button class="mbtn ico" type="button" data-toggle-more="${p.id}" title="Project settings and actions">⋯</button>
          <div class="col-more-menu solo-more-menu ${openMorePid === p.id ? 'open' : ''}">
            ${renderProjectMoreMenuItemsHtml(p, { isMobile: true })}
          </div>
        </div>
        <button class="mbtn" type="button" data-solo-shelve="${p.id}">Shelve →</button>
      </div>
    `;
    sheetBackdropEl.classList.remove('open');
    return;
  }

  // 2-State Global Overview (Closed <-> With Todos)
  const filtered = term ? openProjects.filter(p => projectMatches(p, term)) : openProjects;
  const allTodosShown = filtered.length > 0 && filtered.every(p => todosOpenIds.has(p.id));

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

    ${filtered.map(p => {
      const showTodos = todosOpenIds.has(p.id);
      const openTodos = countOpenTodos(p);
      const liveAi = (p.aiSessions || []).find(s => s.status === 'running' || s.status === 'input');
      const openPrs = p.githubDisabled ? 0 : (p.github?.prs || []).filter(pr => pr.state !== 'merged').length;
      return `
        <article class="ov-item ${showTodos ? 'with-todos' : ''}" style="--accent:${p.accent}">
          <div class="ov-header" data-toggle-ov-todos="${p.id}">
            ${p.cover ? `<img class="ov-bg" src="${escapeHtml(p.cover)}" alt="">` : ''}
            <div class="ov-row1">
              <div class="ov-title">
                <i class="col-dot"></i>
                <span>${escapeHtml(p.name)}</span>
              </div>
              <div class="ov-right">
                ${liveAi ? `<span class="ov-mini-pill" title="Active AI session"><i class="ai-dot ${liveAi.status}"></i>AI</span>` : ''}
                ${openPrs > 0 ? `<span class="ov-mini-pill" title="${openPrs} open PRs">⑂ ${openPrs}</span>` : ''}
                ${openTodos > 0 ? `<span class="ov-todo-count">${openTodos}</span>` : ''}
                <button class="ov-focus-btn" type="button" data-focus-alone="${p.id}" title="Open ${escapeHtml(p.name)} alone">
                  ${ICONS.solo}
                </button>
              </div>
            </div>
            <div class="ov-row2">
              <span class="ov-preview">${escapeHtml(firstLinePreview(p))}</span>
              <span class="ov-age">${escapeHtml(p.updated)}</span>
            </div>
          </div>

          <div class="ov-todos-tray">
            ${renderPhoneTodosTrayHtml(p)}
            <div class="ov-todos-footer">
              <button class="ov-open-link" type="button" data-focus-alone="${p.id}">Open project ⤢</button>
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

  mobBarEl.innerHTML = `
    <button class="mbtn ws-trigger" type="button" data-mob-sheet="ws" title="Switch Workspace">
      <span class="mbtn-ws-dot" style="background:${ws.accent};"></span>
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

  sheetBackdropEl.classList.toggle('open', !!sheetMode);
  if (!sheetMode) {
    sheetEl.innerHTML = '';
    return;
  }

  if (sheetMode === 'ws') {
    const fin = archivedProjects.filter(p => p.archive?.status === 'finished').length;
    const can = archivedProjects.filter(p => p.archive?.status === 'cancelled').length;
    const curTheme = getThemeMeta(activeTheme);
    sheetEl.innerHTML = `
      <div class="sheet-pill"></div>
      <div class="sheet-head"><span>Workspaces</span><button class="tool-ico" type="button" data-close-sheet>✕</button></div>
      ${appState.workspaces.map(w => {
        const liveCount = (w.projectIds || []).filter(id => appState.projects[id] && !appState.projects[id].archive).length;
        return `
          <button class="sheet-opt ${w.id === ws.id ? 'current' : ''}" type="button" data-pick-ws="${w.id}">
            <span class="sheet-ws-swatch" style="background:${w.accent};"></span>
            <strong class="sheet-opt-grow">${escapeHtml(w.name)}</strong>
            <span class="sheet-opt-meta">${liveCount}</span>
          </button>
        `;
      }).join('')}
      <div class="sheet-arch-wrap">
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
          <button class="sheet-opt" type="button" data-unshelve-mob="${p.id}">
            ${p.cover ? `<img class="sheet-thumb" src="${escapeHtml(p.cover)}" alt="">` : '<span class="sheet-thumb spine-thumb-empty"></span>'}
            <div class="sheet-opt-grow">
              <div class="sheet-opt-name">${escapeHtml(p.name)}</div>
              <div class="sheet-opt-note">${escapeHtml(p.shelfNote || '')}</div>
            </div>
            <span class="sheet-opt-cta">← Open</span>
          </button>
        `).join('')}
    `;
  }
}

function render(opts = {}) {
  applyMinimapHeight(appState.minimapHeight || 42);
  const { ws, openProjects, shelvedProjects, archivedProjects } = getWorkspaceLists(appState);
  const term = searchQuery.trim().toLowerCase();

  renderWorkspacesRail(archivedProjects);
  renderWorkspacePopover();
  centerNoticeEl.innerHTML = renderSearchGhostHtml(archivedProjects, term);

  rowEl.innerHTML = openProjects.map((p, idx) => {
    const w = Math.max(185, Math.min(820, Number(ws.widths?.[p.id]) || 340));
    const pMatch = projectMatches(p, term);
    const localEntry = localPaths[p.id];
    const isCopied = copiedFolderPid === p.id;
    return `
      <article class="pcol ${term && !pMatch ? 'search-miss' : ''} ${openMorePid === p.id ? 'menu-open' : ''}" id="col-${p.id}" data-col-id="${p.id}" style="--accent:${p.accent}; --col-w:${w}px;">
        <div class="col-cover" draggable="true" data-col-drag="${p.id}">
          <div class="col-cover-media">
            ${p.cover ? `<img class="col-cover-img" src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.name)}">` : ''}
          </div>
          <div class="col-cover-top">
            <div class="col-top-btns">
              ${localEntry?.path ? `
                <button class="col-hdr-btn desktop-only ${isCopied ? 'is-copied' : ''}" type="button" data-trigger-local-folder="${p.id}" title="${escapeHtml(formatLocalFolderTooltip(localEntry))}">
                  ${isCopied ? '✓ Copied' : ICONS.folder}
                </button>
              ` : ''}
              ${idx > 0 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|-1" title="Move left">←</button>` : ''}
              ${idx < openProjects.length - 1 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|1" title="Move right">→</button>` : ''}
              <button class="col-hdr-btn" type="button" data-shelve="${p.id}">Shelve →</button>
              <div class="col-more-wrap">
                <button class="col-hdr-btn" type="button" data-toggle-more="${p.id}" title="Project settings and actions">⋯</button>
                <div class="col-more-menu ${openMorePid === p.id ? 'open' : ''}">
                  ${renderProjectMoreMenuItemsHtml(p, { isMobile: false })}
                </div>
              </div>
            </div>
          </div>
          <div class="col-cover-bottom">
            <h2 class="col-title">${escapeHtml(p.name)}</h2>
            <span class="col-age">${escapeHtml(p.updated)}</span>
          </div>
        </div>
        <div class="col-cards" data-cards-list="${p.id}">
          ${renderUnifiedCardStackHtml(p, { term, editingKey, expandedMoreSet, expandedAiIds })}
        </div>
      </article>
      <div class="col-gutter" data-gutter-for="${p.id}" title="Drag to resize · Double-click to reset"></div>
    `;
  }).join('');

  renderShelf(shelvedProjects);
  renderMinimap();
  renderArchiveModal(archivedProjects);
  renderProjectModal();
  renderGalleryLightbox();
  bindRowInteractions();
  renderMobile();

  if (opts.newlyOpenedId) {
    document.getElementById(`col-${opts.newlyOpenedId}`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
  }
}

function bindRowInteractions() {
  const ws = getActiveWorkspace(appState);

  document.querySelectorAll('[data-col-drag], [data-shelf-drag]').forEach(el => {
    el.addEventListener('dragstart', e => {
      if (e.target.closest('button')) {
        e.preventDefault();
        return;
      }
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
    const colId = colEl.dataset.colId;
    colEl.addEventListener('dragover', e => {
      if (draggedColId && draggedColId !== colId) {
        e.preventDefault();
        document.querySelectorAll('.col-drop-before').forEach(x => x.classList.remove('col-drop-before'));
        colEl.classList.add('col-drop-before');
      } else if (draggedCard && draggedCard.projectId !== colId && !draggedCard.kind) {
        e.preventDefault();
      }
    });
    colEl.addEventListener('dragleave', () => colEl.classList.remove('col-drop-before'));
    colEl.addEventListener('drop', e => {
      colEl.classList.remove('col-drop-before');
      if (draggedColId && draggedColId !== colId) {
        e.preventDefault();
        ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== draggedColId);
        ws.projectIds = ws.projectIds.filter(id => id !== draggedColId);
        const tIdx = ws.projectIds.indexOf(colId);
        ws.projectIds.splice(tIdx < 0 ? ws.projectIds.length : tIdx, 0, draggedColId);
        saveState(appState);
        render();
      } else if (draggedCard && draggedCard.projectId !== colId && !draggedCard.kind) {
        e.preventDefault();
        moveCard(appState, draggedCard.projectId, draggedCard.cardId, colId, null);
        saveState(appState);
        render();
      }
    });
  });

  document.querySelectorAll('[data-card]').forEach(cardEl => {
    cardEl.addEventListener('dragstart', e => {
      if (e.target.closest('button, input, textarea, select, a, form')) {
        e.preventDefault();
        return;
      }
      e.stopPropagation();
      const [projectId, cardId] = cardEl.dataset.card.split('|');
      draggedColId = null;
      draggedCard = { projectId, cardId, kind: cardEl.dataset.kind || null };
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
      const [pid, cid] = cardEl.dataset.card.split('|');
      if (pid === draggedCard.projectId && cid === draggedCard.cardId) return;
      if (pid !== draggedCard.projectId && draggedCard.kind) return;
      e.preventDefault();
      e.stopPropagation();
      document.querySelectorAll('.card-drop-above').forEach(x => x.classList.remove('card-drop-above'));
      cardEl.classList.add('card-drop-above');
    });
    cardEl.addEventListener('dragleave', () => cardEl.classList.remove('card-drop-above'));
    cardEl.addEventListener('drop', e => {
      if (!draggedCard) return;
      const [dstPid, dstCid] = cardEl.dataset.card.split('|');
      if (dstPid === draggedCard.projectId && dstCid === draggedCard.cardId) return;
      if (dstPid !== draggedCard.projectId && draggedCard.kind) return;
      e.preventDefault();
      e.stopPropagation();
      cardEl.classList.remove('card-drop-above');
      moveCard(appState, draggedCard.projectId, draggedCard.cardId, dstPid, dstCid);
      saveState(appState);
      render();
    });
  });

  rowEl.querySelectorAll('[data-gutter-for]').forEach(gutter => {
    const pid = gutter.dataset.gutterFor;
    const colEl = document.getElementById(`col-${pid}`);
    if (!colEl) return;
    let active = false;
    let startX = 0;
    let startW = 340;
    const onMove = e => {
      if (!active) return;
      const nextW = Math.max(185, Math.min(820, Math.round(startW + (e.clientX - startX))));
      colEl.style.setProperty('--col-w', `${nextW}px`);
      ws.widths = ws.widths || {};
      ws.widths[pid] = nextW;
      renderMinimap();
    };
    const finish = () => {
      if (!active) return;
      active = false;
      gutter.classList.remove('is-resizing');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      saveState(appState);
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
      ws.widths = ws.widths || {};
      ws.widths[pid] = 340;
      saveState(appState);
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

// Minimap interactions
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
    appState.minimapHeight = applyMinimapHeight(startH + (ev.clientY - startY));
  };
  const onUp = () => {
    mmHeightResizerEl.classList.remove('dragging');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
    saveState(appState);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
});
mmHeightResizerEl.addEventListener('dblclick', () => {
  appState.minimapHeight = applyMinimapHeight(42);
  saveState(appState);
});

scrollerEl.addEventListener('scroll', syncLens, { passive: true });
window.addEventListener('resize', syncLens);

// Desktop expandable search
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

// Shelf drag-to-shelve
shelfEl.addEventListener('dragover', e => {
  if (!draggedColId) return;
  e.preventDefault();
  shelfEl.classList.add('drag-over');
});
shelfEl.addEventListener('dragleave', e => {
  if (!shelfEl.contains(e.relatedTarget)) shelfEl.classList.remove('drag-over');
});
shelfEl.addEventListener('drop', e => {
  if (!draggedColId) return;
  e.preventDefault();
  shelfEl.classList.remove('drag-over');
  const ws = getActiveWorkspace(appState);
  if (!ws.shelvedIds.includes(draggedColId)) ws.shelvedIds.push(draggedColId);
  saveState(appState);
  render();
});

function applyQuickResize(variant) {
  const { ws, openProjects } = getWorkspaceLists(appState);
  if (!openProjects.length) return;
  ws.widths = ws.widths || {};
  if (variant === 'fit') {
    const avail = scrollerEl.clientWidth - 28 - (openProjects.length * 14);
    const each = Math.max(185, Math.floor(avail / openProjects.length));
    openProjects.forEach(p => { ws.widths[p.id] = each; });
  } else if (variant === 'equal') {
    openProjects.forEach(p => { ws.widths[p.id] = 340; });
  } else if (variant === 'compact') {
    openProjects.forEach(p => { ws.widths[p.id] = 235; });
  } else if (variant === 'wide') {
    openProjects.forEach(p => { ws.widths[p.id] = 445; });
  }
  saveState(appState);
  render();
}

// Inline "+ Add todo..." and Project Modal forms
document.addEventListener('submit', e => {
  const settingsForm = e.target.closest('[data-proj-settings-form]');
  if (settingsForm && projModal?.mode === 'settings') {
    e.preventDefault();
    const res = updateProjectSettings(appState, projModal.pid, projModal.draft, localPaths);
    if (!res.ok) {
      projModal.error = res.error;
      renderProjectModal();
      return;
    }
    if (soloProjectId === projModal.pid) {
      const { ws } = getWorkspaceLists(appState);
      soloProjectId = (ws.projectIds || []).includes(res.id) ? res.id : null;
    }
    projModal = null;
    saveState(appState);
    saveLocalPaths(localPaths);
    render();
    return;
  }

  const folderForm = e.target.closest('[data-local-folder-form]');
  if (folderForm && projModal?.mode === 'local-folder') {
    e.preventDefault();
    const cleanPath = String(projModal.path || '').trim();
    if (cleanPath) {
      localPaths[projModal.pid] = {
        path: cleanPath,
        action: projModal.action || 'copy',
        customUri: String(projModal.customUri || '').trim()
      };
    } else {
      delete localPaths[projModal.pid];
    }
    projModal = null;
    saveLocalPaths(localPaths);
    render();
    return;
  }

  const archForm = e.target.closest('[data-archive-confirm-form]');
  if (archForm && projModal?.mode === 'archive') {
    e.preventDefault();
    const { pid, status, outcome } = projModal;
    archiveProject(appState, pid, status, outcome);
    if (soloProjectId === pid) soloProjectId = null;
    projModal = null;
    saveState(appState);
    render();
    return;
  }

  const cardForm = e.target.closest('[data-add-todo-card]');
  if (cardForm) {
    e.preventDefault();
    const inp = cardForm.querySelector('.todo-add-input');
    const text = inp?.value.trim();
    if (!text) return;
    const key = cardForm.dataset.addTodoCard;
    const [pid, cid] = key.split('|');
    const p = appState.projects[pid];
    const c = p?.cards?.find(x => x.id === cid);
    if (c) {
      c.raw = appendTodoToMarkdown(c.raw, text);
      p.updated = 'Just now';
      saveState(appState);
      const inMob = !!cardForm.closest('#mobShell');
      render();
      (inMob ? mobShellEl : rowEl)?.querySelector(`[data-add-todo-card="${key}"] .todo-add-input`)?.focus();
    }
    return;
  }

  const projForm = e.target.closest('[data-add-todo-proj]');
  if (projForm) {
    e.preventDefault();
    const inp = projForm.querySelector('.todo-add-input');
    const text = inp?.value.trim();
    if (!text) return;
    const pid = projForm.dataset.addTodoProj;
    const p = appState.projects[pid];
    if (p) {
      addTodoToProject(p, text);
      saveState(appState);
      render();
      mobShellEl?.querySelector(`[data-add-todo-proj="${pid}"] .todo-add-input`)?.focus();
    }
  }
});

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (galLb) {
    if (e.key === 'Escape') { galLb = null; renderGalleryLightbox(); return; }
    if (e.key === 'ArrowLeft') { galLb.idx -= 1; renderGalleryLightbox(); return; }
    if (e.key === 'ArrowRight') { galLb.idx += 1; renderGalleryLightbox(); return; }
  }
  if (e.key === 'Escape' && themeDdOpen) {
    themeDdOpen = false;
    renderThemeSwitcher();
    return;
  }
  if (e.key === 'Escape' && projModal) {
    projModal = null;
    renderProjectModal();
    return;
  }
  if (e.key === 'Escape' && openMorePid) {
    openMorePid = null;
    render();
    return;
  }
  if (e.key === 'Escape' && archModalOpen) {
    archModalOpen = false;
    render();
    return;
  }
  if (e.key === '/' && !e.target.closest('input, textarea, [contenteditable]')) {
    e.preventDefault();
    setSearchOpen(true);
  }
});

// Delegated click handlers
document.addEventListener('click', e => {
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

  if (e.target.closest('[data-open-phone-sim]')) {
    const modal = document.getElementById('phoneSimModal');
    const frame = document.getElementById('phoneSimFrame');
    if (modal && frame) {
      frame.src = window.location.href;
      modal.classList.add('open');
    }
    return;
  }
  if (e.target.closest('[data-close-phone-sim]') || e.target.id === 'phoneSimModal') {
    const modal = document.getElementById('phoneSimModal');
    const frame = document.getElementById('phoneSimFrame');
    if (modal) modal.classList.remove('open');
    if (frame) frame.src = 'about:blank';
    return;
  }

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

  // Bento Gallery lightbox
  const openGal = e.target.closest('[data-open-gallery]');
  if (openGal) {
    const [pid, idxStr] = openGal.dataset.openGallery.split('|');
    galLb = { pid, idx: Number(idxStr) || 0 };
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

  // Archive modal & project lifecycle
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
    const pid = archPeek.dataset.archPeek;
    if (archPeekIds.has(pid)) archPeekIds.delete(pid);
    else archPeekIds.add(pid);
    render();
    return;
  }
  const archRestore = e.target.closest('[data-arch-restore]');
  if (archRestore) {
    const pid = archRestore.dataset.archRestore;
    restoreArchivedProject(appState, pid);
    saveState(appState);
    render({ newlyOpenedId: pid });
    return;
  }
  const moreBtn = e.target.closest('[data-toggle-more]');
  if (moreBtn) {
    e.stopPropagation();
    const pid = moreBtn.dataset.toggleMore;
    openMorePid = openMorePid === pid ? null : pid;
    render();
    return;
  }
  const openSettingsBtn = e.target.closest('[data-open-proj-settings]');
  if (openSettingsBtn) {
    openProjectSettingsModal(openSettingsBtn.dataset.openProjSettings);
    return;
  }
  const openFolderBtn = e.target.closest('[data-open-local-folder]');
  if (openFolderBtn) {
    openLocalFolderModal(openFolderBtn.dataset.openLocalFolder);
    return;
  }
  const triggerFolderBtn = e.target.closest('[data-trigger-local-folder]');
  if (triggerFolderBtn) {
    triggerLocalFolderShortcut(triggerFolderBtn.dataset.triggerLocalFolder);
    return;
  }
  const openArchConfirm = e.target.closest('[data-open-archive-confirm]');
  if (openArchConfirm) {
    const [pid, status] = openArchConfirm.dataset.openArchiveConfirm.split('|');
    openArchiveConfirmModal(pid, status);
    return;
  }
  if (e.target.closest('[data-close-proj-modal]') || e.target === projModalBackdropEl) {
    projModal = null;
    renderProjectModal();
    return;
  }
  if (e.target.closest('[data-toggle-cover-url]') && projModal?.mode === 'settings') {
    projModal.draft.showUrlInput = !projModal.draft.showUrlInput;
    renderProjectModal();
    if (projModal.draft.showUrlInput) setTimeout(() => document.getElementById('projCoverUrlInp')?.focus(), 20);
    return;
  }
  if (e.target.closest('[data-clear-proj-cover]') && projModal?.mode === 'settings') {
    projModal.draft.cover = '';
    renderProjectModal();
    return;
  }
  const pickCoverPreset = e.target.closest('[data-pick-cover-preset]');
  if (pickCoverPreset && projModal?.mode === 'settings') {
    projModal.draft.cover = pickCoverPreset.dataset.pickCoverPreset;
    renderProjectModal();
    return;
  }
  const pickAccent = e.target.closest('[data-pick-proj-accent]');
  if (pickAccent && projModal?.mode === 'settings') {
    projModal.draft.accent = pickAccent.dataset.pickProjAccent;
    renderProjectModal();
    return;
  }
  const wsChk = e.target.closest('[data-proj-ws-chk]');
  if (wsChk && projModal?.mode === 'settings') {
    const wid = wsChk.dataset.projWsChk;
    const cur = new Set(projModal.draft.workspaceIds);
    if (wsChk.checked) cur.add(wid);
    else cur.delete(wid);
    projModal.draft.workspaceIds = [...cur];
    return;
  }
  if (e.target.closest('[data-clear-local-folder]') && projModal?.mode === 'local-folder') {
    delete localPaths[projModal.pid];
    projModal = null;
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
  if (focusBtn) {
    e.stopPropagation();
    enterSolo(focusBtn.dataset.focusAlone);
    return;
  }
  if (e.target.closest('[data-exit-solo]')) {
    exitSolo();
    return;
  }
  const soloShelve = e.target.closest('[data-solo-shelve]');
  if (soloShelve) {
    const pid = soloShelve.dataset.soloShelve;
    const { ws } = getWorkspaceLists(appState);
    if (!ws.shelvedIds.includes(pid)) ws.shelvedIds.push(pid);
    soloProjectId = null;
    saveState(appState);
    render();
    return;
  }
  const ovHdr = e.target.closest('[data-toggle-ov-todos]');
  if (ovHdr && !e.target.closest('button')) {
    const id = ovHdr.dataset.toggleOvTodos;
    if (todosOpenIds.has(id)) todosOpenIds.delete(id);
    else todosOpenIds.add(id);
    renderMobile();
    return;
  }
  if (e.target.closest('#btnToggleAllTodos')) {
    const { openProjects } = getWorkspaceLists(appState);
    const allOpen = openProjects.every(p => todosOpenIds.has(p.id));
    if (allOpen) todosOpenIds.clear();
    else openProjects.forEach(p => todosOpenIds.add(p.id));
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
    appState.activeWorkspaceId = pickWs.dataset.pickWs;
    sheetMode = null;
    soloProjectId = null;
    saveState(appState);
    render();
    return;
  }
  const unshelve = e.target.closest('[data-unshelve-mob]');
  if (unshelve) {
    const pid = unshelve.dataset.unshelveMob;
    const { ws } = getWorkspaceLists(appState);
    ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== pid);
    sheetMode = null;
    saveState(appState);
    render();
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
  const ws = getActiveWorkspace(appState);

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
    appState.activeWorkspaceId = sw.dataset.switchWs;
    popMode = null;
    scrollerEl.scrollLeft = 0;
    saveState(appState);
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
  if (toggleMember) {
    const pid = toggleMember.dataset.wsToggleProj;
    if (toggleMember.checked) {
      if (!ws.projectIds.includes(pid)) ws.projectIds.push(pid);
      ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== pid);
    } else {
      ws.projectIds = ws.projectIds.filter(id => id !== pid);
      ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== pid);
    }
    saveState(appState);
    render();
    return;
  }

  if (e.target.closest('[data-new-project-in-ws]')) {
    const id = uid('proj');
    const accent = PROJECT_ACCENTS[Object.keys(appState.projects).length % PROJECT_ACCENTS.length].hex;
    appState.projects[id] = {
      id,
      name: 'New Project',
      accent,
      cover: 'assets/vrtti-cover.jpg',
      updated: 'Just now',
      shelfNote: '',
      git: null,
      cards: [
        { id: uid('c'), format: 'md', raw: '### Where I left off\nNew project.' },
        { id: uid('c'), format: 'md', raw: '### Next up\n- [ ] First milestone' }
      ]
    };
    ws.projectIds.unshift(id);
    ws.widths[id] = 340;
    popMode = null;
    saveState(appState);
    render();
    return;
  }

  if (e.target.closest('[data-create-ws-confirm]')) {
    const name = document.getElementById('newWsName')?.value.trim() || 'Workspace';
    const short = (document.getElementById('newWsShort')?.value.trim() || name.slice(0, 3)).toUpperCase();
    const accent = PROJECT_ACCENTS[appState.workspaces.length % PROJECT_ACCENTS.length].hex;
    const newWs = { id: uid('ws'), short, name, accent, projectIds: ws.projectIds.slice(0, 2), shelvedIds: [], widths: {} };
    appState.workspaces.push(newWs);
    appState.activeWorkspaceId = newWs.id;
    popMode = null;
    saveState(appState);
    render();
    return;
  }

  if (e.target.closest('[data-toggle-shelf-width]')) {
    shelfWide = !shelfWide;
    render();
    return;
  }

  const openBtn = e.target.closest('[data-open-proj]');
  if (openBtn) {
    const pid = openBtn.dataset.openProj;
    ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== pid);
    saveState(appState);
    render({ newlyOpenedId: pid });
    return;
  }

  const shelveBtn = e.target.closest('[data-shelve]');
  if (shelveBtn) {
    const pid = shelveBtn.dataset.shelve;
    ws.shelvedIds = ws.shelvedIds || [];
    if (!ws.shelvedIds.includes(pid)) ws.shelvedIds.push(pid);
    saveState(appState);
    render();
    return;
  }

  const colStep = e.target.closest('[data-col-step]');
  if (colStep) {
    const [pid, dirStr] = colStep.dataset.colStep.split('|');
    const { openProjects } = getWorkspaceLists(appState);
    const idx = openProjects.findIndex(p => p.id === pid);
    const other = openProjects[idx + Number(dirStr)];
    if (other) {
      const a = ws.projectIds.indexOf(pid);
      const b = ws.projectIds.indexOf(other.id);
      [ws.projectIds[a], ws.projectIds[b]] = [ws.projectIds[b], ws.projectIds[a]];
      saveState(appState);
      render();
    }
    return;
  }

  const check = e.target.closest('[data-md-check]');
  if (check) {
    const [pid, cid, lineStr] = check.dataset.mdCheck.split('|');
    const p = appState.projects[pid];
    const c = p?.cards?.find(x => x.id === cid);
    if (c) {
      c.raw = toggleMarkdownCheckbox(c.raw, Number(lineStr));
      p.updated = 'Just now';
      saveState(appState);
      render();
    }
    return;
  }

  const initTodo = e.target.closest('[data-init-todo-card]');
  if (initTodo) {
    const key = initTodo.dataset.initTodoCard;
    const [pid, cid] = key.split('|');
    const p = appState.projects[pid];
    const c = p?.cards?.find(x => x.id === cid);
    if (c) {
      c.raw = `${(c.raw || '').trim()}\n- [ ] New todo`;
      saveState(appState);
      render();
      rowEl.querySelector(`[data-add-todo-card="${key}"] .todo-add-input`)?.focus();
    }
    return;
  }

  const cardStep = e.target.closest('[data-card-step]');
  if (cardStep) {
    const [pid, cid, dirStr] = cardStep.dataset.cardStep.split('|');
    const p = appState.projects[pid];
    if (p) {
      const i = p.cards.findIndex(c => c.id === cid);
      const j = i + Number(dirStr);
      if (p.cards[j]) {
        [p.cards[i], p.cards[j]] = [p.cards[j], p.cards[i]];
        saveState(appState);
        render();
      }
    }
    return;
  }

  const editBtn = e.target.closest('[data-edit]');
  if (editBtn) { editingKey = editBtn.dataset.edit; render(); return; }
  if (e.target.closest('[data-cancel-edit]')) { editingKey = null; render(); return; }

  const saveBtn = e.target.closest('[data-save-edit]');
  if (saveBtn) {
    const key = saveBtn.dataset.saveEdit;
    const [pid, cid] = key.split('|');
    const box = document.querySelector(`[data-editor="${key}"]`);
    const p = appState.projects[pid];
    const c = p?.cards?.find(x => x.id === cid);
    if (c && box) {
      c.raw = box.querySelector('textarea').value;
      c.format = box.querySelector('[data-fmt]').value;
      p.updated = 'Just now';
      editingKey = null;
      saveState(appState);
      render();
    }
    return;
  }

  const delBtn = e.target.closest('[data-del]');
  if (delBtn) {
    const [pid, cid] = delBtn.dataset.del.split('|');
    const p = appState.projects[pid];
    if (p) {
      p.cards = p.cards.filter(c => c.id !== cid);
      saveState(appState);
      render();
    }
    return;
  }

  const addBtn = e.target.closest('[data-add-card]');
  if (addBtn) {
    const [pid, fmt] = addBtn.dataset.addCard.split('|');
    const p = appState.projects[pid];
    if (p) {
      const nc = {
        id: uid('c'),
        format: fmt,
        raw: fmt === 'md' ? '### Note\n- [ ] Next step...' : fmt === 'txt' ? 'plain text...' : '<div>HTML</div>'
      };
      p.cards.push(nc);
      editingKey = `${p.id}|${nc.id}`;
      saveState(appState);
      render();
    }
    return;
  }

  const img = e.target.closest('.snip-html img, .md-img');
  if (img) {
    singleLightboxImgEl.src = img.src;
    singleLightboxEl.classList.add('open');
  }
});

singleLightboxEl.addEventListener('click', () => singleLightboxEl.classList.remove('open'));

document.getElementById('btnReset')?.addEventListener('click', () => {
  appState = resetState();
  localPaths = resetLocalPaths();
  editingKey = null;
  searchQuery = '';
  searchFieldEl.value = '';
  setSearchOpen(false);
  popMode = null;
  openMorePid = null;
  projModal = null;
  copiedFolderPid = null;
  expandedMoreSet.clear();
  expandedAiIds.clear();
  archModalOpen = false;
  archFilter = 'all';
  archPeekIds.clear();
  todosOpenIds.clear();
  soloProjectId = null;
  sheetMode = null;
  mobQuery = '';
  mobSearchOpen = false;
  render();
});

render();
