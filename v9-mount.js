// Shared Round-9 Desktop + Phone Controller (converged Prototype V baseline + Round 9 hooks):
// - Preserves 27" Desktop board + <=768px 2-State Phone Overview (Closed <-> With Todos),
//   Focus Alone (⤢ / ← Back), and Minimal 4-control Bottom Thumb Bar.
// - Adds inline "+ Add todo…" form handling (both in desktop/solo cards and phone Todos tray),
//   Archive lifecycle (Finished / Cancelled / Peek / Restore), AI session row expansion,
//   and Multi-Photo Gallery Lightbox carousel.

import {
  saveV9State, getActiveWorkspace, getWorkspaceLists,
  renderSnippet, renderCardBodyWithTodoAdd, renderPhoneTodosTrayHtml,
  appendTodoToMarkdown, addTodoToProject, toggleMarkdownCheckbox,
  archiveProject, restoreArchivedProject,
  escapeHtml, uid, MARIANA_ACCENTS, RESIZE_ICONS, SEARCH_SVG, ICONS, V9_ICONS,
  renderGitSeamHtml, renderGitCardHtml, firstLinePreview, countOpenTodos
} from './v9-shared.js';

export function mountV9App({
  getAppState,
  resetAppState,
  saveState = saveV9State,
  renderUnderHeaderHtml = null,
  renderSpecialtyCardsHtml = () => '',
  renderShelfFooterHtml = () => '',
  renderWsRailFooterHtml = () => '',
  renderCenterTopNoticeHtml = () => '',
  renderPageBottomHtml = () => '',
  renderMobileSheetFooterHtml = () => '',
  renderMobileOverviewFooterHtml = () => '',
  onExtraClick = () => false
}) {
  if (window.self !== window.top) {
    document.documentElement.classList.add('in-sim-iframe');
  }

  let shelfWide = false;
  let editingKey = null;
  let searchQuery = '';
  let searchExpanded = false;
  let ddOpen = false;
  let popMode = null;
  let openMorePid = null;
  let draggedColId = null;
  let draggedCard = null;

  const openGitSeams = new Set(['vrtti']);
  const expandedAiIds = new Set();

  // Archive modal / filter / card-peek state
  let archModalOpen = false;
  let archFilter = 'all'; // 'all' | 'finished' | 'cancelled'
  const archPeekIds = new Set();

  // Gallery lightbox state
  let galLb = null; // { pid, idx } | null

  // Phone state (2-state overview Closed <-> With Todos + Focus Alone)
  const todosOpenIds = new Set();
  let soloProjectId = null;
  let savedScrollY = 0;
  let mobSearchOpen = false;
  let mobQuery = '';
  let sheetMode = null; // 'ws' | 'shelf' | null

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
  const pageBottomEl = document.getElementById('pageBottomSlot');
  const shelfEl = document.getElementById('shelf');

  const mobShellEl = document.getElementById('mobShell');
  const mobBarEl = document.getElementById('mobBar');
  const sheetBackdropEl = document.getElementById('mobSheetBackdrop');
  const sheetEl = document.getElementById('mobSheet');

  const archBackdropEl = document.getElementById('archModalBackdrop');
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
  searchBtnEl.innerHTML = SEARCH_SVG;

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

  function projectMatches(p, term) {
    if (!term) return true;
    if (p.name.toLowerCase().includes(term)) return true;
    if ((p.cards || []).some(c => c.raw.toLowerCase().includes(term))) return true;
    if (p.git && (p.git.branch.toLowerCase().includes(term) || p.git.commits.some(cm => cm.msg.toLowerCase().includes(term)))) return true;
    if (p.github && (
      p.github.prs.some(pr => pr.title.toLowerCase().includes(term) || `#${pr.num}`.includes(term)) ||
      p.github.issues.some(is => is.title.toLowerCase().includes(term) || `#${is.num}`.includes(term))
    )) return true;
    if ((p.aiSessions || []).some(s => s.title.toLowerCase().includes(term) || s.summary.toLowerCase().includes(term))) return true;
    if (p.archive && (p.archive.outcome || '').toLowerCase().includes(term)) return true;
    return false;
  }

  function setSearchOpen(open) {
    searchExpanded = open || searchQuery.trim().length > 0;
    searchBoxEl.classList.toggle('is-expanded', searchExpanded);
    if (open) setTimeout(() => searchFieldEl.focus(), 20);
  }

  function renderArchiveItemsListHtml(archivedProjects) {
    const filtered = archivedProjects.filter(p => archFilter === 'all' || p.archive?.status === archFilter);
    if (!filtered.length) {
      return `<div style="font-size:13px;color:var(--st-muted);padding:10px 2px;">No ${archFilter === 'all' ? '' : archFilter + ' '}archived projects.</div>`;
    }
    return filtered.map(p => {
      const st = p.archive.status;
      const peek = archPeekIds.has(p.id);
      return `
        <div class="arch-item ${peek ? 'peek-open' : ''}" data-arch-card="${p.id}">
          <div class="arch-item-main">
            <img class="arch-thumb" src="${escapeHtml(p.cover)}" alt="">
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
              <button class="st-btn" type="button" data-arch-restore="${p.id}" title="Restore project back onto active board">↩ Restore</button>
            </div>
          </div>
          <div class="arch-peek-cards">
            ${(p.cards || []).map(c => `<div class="snip-card" style="padding:7px 9px;">${renderSnippet(c, p.id)}</div>`).join('')}
          </div>
        </div>
      `;
    }).join('');
  }

  function renderArchiveModal(archivedProjects) {
    if (!archBackdropEl) return;
    archBackdropEl.classList.toggle('open', archModalOpen);
    if (!archModalOpen) { archBackdropEl.innerHTML = ''; return; }
    const finCount = archivedProjects.filter(p => p.archive?.status === 'finished').length;
    const canCount = archivedProjects.filter(p => p.archive?.status === 'cancelled').length;

    archBackdropEl.innerHTML = `
      <div class="arch-modal" role="dialog" aria-label="Project Archive">
        <div class="arch-modal-head">
          <div style="display:flex;align-items:center;gap:8px;">
            <span style="color:var(--st-muted);display:inline-flex;">${V9_ICONS.archive}</span>
            <strong style="font-size:14px;color:var(--st-heading);">Project Archive</strong>
            <span style="font-family:var(--font-mono);font-size:11px;color:var(--st-selection-border);">Finished &amp; Cancelled</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <div class="arch-filters">
              <button class="arch-filter-btn ${archFilter === 'all' ? 'active' : ''}" type="button" data-arch-filter="all">All (${archivedProjects.length})</button>
              <button class="arch-filter-btn ${archFilter === 'finished' ? 'active' : ''}" type="button" data-arch-filter="finished">✓ Finished (${finCount})</button>
              <button class="arch-filter-btn ${archFilter === 'cancelled' ? 'active' : ''}" type="button" data-arch-filter="cancelled">✕ Cancelled (${canCount})</button>
            </div>
            <button class="tool-ico" type="button" data-close-arch-modal aria-label="Close Archive">✕</button>
          </div>
        </div>
        <div class="arch-modal-body">
          ${renderArchiveItemsListHtml(archivedProjects)}
        </div>
      </div>
    `;
  }

  function renderGalleryLightbox() {
    if (!galLightboxEl) return;
    const st = getAppState();
    const p = galLb ? st.projects[galLb.pid] : null;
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
      <div style="display:flex;align-items:center;gap:14px;font-family:var(--font-mono);font-size:12px;color:var(--st-muted);">
        <span>${escapeHtml(p.name)} · ${idx + 1} / ${photos.length}</span>
        <button class="st-btn" type="button" data-close-gal-lb>✕ Close</button>
      </div>
      <div class="gal-lb-stage">
        <button class="gal-lb-nav" type="button" data-step-gal-lb="-1" aria-label="Previous photo">‹</button>
        <img class="gal-lb-img" src="${escapeHtml(cur.src)}" alt="${escapeHtml(cur.label)}">
        <button class="gal-lb-nav" type="button" data-step-gal-lb="1" aria-label="Next photo">›</button>
      </div>
      <div class="gal-lb-caption"><strong>${escapeHtml(cur.label)}</strong> — ${escapeHtml(cur.caption)}</div>
      <div class="gal-lb-thumbs">
        ${photos.map((ph, i) => `
          <img class="gal-lb-thumb ${i === idx ? 'active' : ''}" src="${escapeHtml(ph.src)}" alt="${escapeHtml(ph.label)}" data-jump-gal-lb="${i}">
        `).join('')}
      </div>
    `;
  }

  function renderWorkspacesRail(archivedProjects) {
    const st = getAppState();
    const activeWs = getActiveWorkspace(st);
    wsRailEl.innerHTML = `
      ${st.workspaces.map((w, i) => {
        const liveCount = (w.projectIds || []).filter(id => st.projects[id] && !st.projects[id].archive).length;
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
      ${renderWsRailFooterHtml({ archivedProjects })}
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
        const targetWs = st.workspaces.find(w => w.id === wsId);
        if (targetWs && !targetWs.projectIds.includes(draggedColId)) {
          targetWs.projectIds.push(draggedColId);
          targetWs.widths[draggedColId] = 340;
          saveState(st);
          render();
        }
      });
    });
  }

  function renderWorkspacePopover() {
    const st = getAppState();
    const ws = getActiveWorkspace(st);
    wsPopoverEl.classList.toggle('open', !!popMode);
    if (!popMode) { wsPopoverEl.innerHTML = ''; return; }

    if (popMode === 'manage') {
      const liveProjects = Object.values(st.projects).filter(p => !p.archive);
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
        <div style="border-top:1px solid #353D47;padding-top:8px;display:flex;justify-content:space-between;">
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
        <input id="newWsName" class="mm-search-input" type="text" placeholder="Name (e.g. Research)" style="width:100%;">
        <input id="newWsShort" class="mm-search-input" type="text" maxlength="4" placeholder="Short label (e.g. R&D)" style="width:100%;">
        <div style="display:flex;justify-content:flex-end;gap:6px;">
          <button class="st-btn" type="button" data-close-pop>Cancel</button>
          <button class="st-btn is-active" type="button" data-create-ws-confirm>Create</button>
        </div>
      `;
      setTimeout(() => document.getElementById('newWsName')?.focus(), 20);
    }
  }

  function renderMinimap() {
    const st = getAppState();
    const { ws, openProjects } = getWorkspaceLists(st);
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

  function renderShelf(shelvedProjects, archivedProjects) {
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
            <img class="spine-thumb" src="${escapeHtml(p.cover)}" alt="">
            <span class="spine-text">${escapeHtml(p.name)}</span>
          </button>
        `).join('')}
      </div>
      <div class="shelf-wide-list">
        <div class="shelf-hint">Click <strong>← Open</strong> (or click any narrow spine) to bring a project onto the board.</div>
        ${shelvedProjects.map(p => `
          <div class="shelf-card" draggable="true" data-shelf-drag="${p.id}" style="--accent:${p.accent}">
            <img class="shelf-card-thumb" src="${escapeHtml(p.cover)}" alt="">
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
      ${renderShelfFooterHtml({ archivedProjects, shelfWide })}
    `;
  }

  function renderColumnCardStackHtml(p, term, gitMode) {
    const cards = p.cards || [];
    const ctx = { term, gitMode, expandedAiIds, openGitSeams };
    return `
      ${cards.map((card, cIdx) => {
        const key = `${p.id}|${card.id}`;
        const hit = term && card.raw.toLowerCase().includes(term);
        const hasTasks = card.format === 'md' && /^[-*]\s+\[[ xX]\]/m.test(card.raw || '');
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
          <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${key}">
            <div class="card-chrome">
              <span class="card-grip">⠿ <span class="fmt-tag">.${escapeHtml(card.format)}</span></span>
              <span class="card-tools">
                ${card.format === 'md' && !hasTasks ? `<button class="tool-ico" type="button" data-init-todo-card="${key}" title="Start checklist in this card">+☑</button>` : ''}
                ${cIdx > 0 ? `<button class="tool-ico" type="button" data-card-step="${key}|-1">↑</button>` : ''}
                ${cIdx < cards.length - 1 ? `<button class="tool-ico" type="button" data-card-step="${key}|1">↓</button>` : ''}
                <button class="tool-ico" type="button" data-edit="${key}">✎</button>
                <button class="tool-ico" type="button" data-del="${key}">✕</button>
              </span>
            </div>
            <div class="card-body" data-dbl-edit="${key}">
              ${renderCardBodyWithTodoAdd(card, p.id)}
            </div>
          </div>
        `;
      }).join('')}
      ${gitMode === 'card' ? renderGitCardHtml(p, term) : ''}
      ${renderSpecialtyCardsHtml(p, ctx)}
      <div class="add-card-row">
        <button class="add-card-btn" type="button" data-add-card="${p.id}|md">+ .md</button>
        <button class="add-card-btn" type="button" data-add-card="${p.id}|txt">+ .txt</button>
        <button class="add-card-btn" type="button" data-add-card="${p.id}|html">+ .html</button>
      </div>
    `;
  }

  function enterSolo(pid) {
    const st = getAppState();
    if (!st.projects[pid]) return;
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
    if (!mobShellEl || !mobBarEl) return;
    const st = getAppState();
    const { ws, openProjects, shelvedProjects, archivedProjects } = getWorkspaceLists(st);
    const term = mobQuery.trim().toLowerCase();
    const gitMode = st.gitMode || 'seam';
    const underHdr = renderUnderHeaderHtml
      ? p => renderUnderHeaderHtml(p, { term, gitMode, openGitSeams, expandedAiIds })
      : p => (gitMode === 'seam' ? renderGitSeamHtml(p, openGitSeams.has(p.id)) : '');

    // 1. FOCUS ALONE (Single Project Full View)
    if (soloProjectId && st.projects[soloProjectId] && !st.projects[soloProjectId].archive) {
      const p = st.projects[soloProjectId];
      mobShellEl.innerHTML = `
        <article class="solo-frame" style="--accent:${p.accent}">
          <div class="solo-cover">
            <img src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.name)}">
            <div class="solo-cover-bottom">
              <h2 class="solo-title">${escapeHtml(p.name)}</h2>
              <span class="col-age">${escapeHtml(p.updated)}</span>
            </div>
          </div>
          ${underHdr(p)}
          <div class="col-cards">
            ${renderColumnCardStackHtml(p, term, gitMode)}
          </div>
        </article>
      `;

      mobBarEl.innerHTML = `
        <button class="mbtn active" type="button" data-exit-solo>← Back</button>
        <div class="mob-bar-right">
          <div class="col-more-wrap">
            <button class="mbtn ico" type="button" data-toggle-more="${p.id}" title="Archive project">⋯</button>
            <div class="col-more-menu ${openMorePid === p.id ? 'open' : ''}" style="top:auto;bottom:calc(100% + 6px);right:0;">
              <button class="col-more-item fin" type="button" data-archive-proj="${p.id}|finished">✓ Archive as Finished</button>
              <button class="col-more-item can" type="button" data-archive-proj="${p.id}|cancelled">✕ Archive as Cancelled</button>
            </div>
          </div>
          <button class="mbtn" type="button" data-solo-shelve="${p.id}">Shelve →</button>
        </div>
      `;
      sheetBackdropEl.classList.remove('open');
      return;
    }

    // 2. 2-STATE OVERVIEW (Strictly Closed <-> With Todos)
    const filtered = term ? openProjects.filter(p => projectMatches(p, term)) : openProjects;
    const allTodosShown = filtered.length > 0 && filtered.every(p => todosOpenIds.has(p.id));

    const activeEl = document.activeElement;
    const wasSearchFocused = activeEl?.id === 'mobSearchInput';
    const selStart = wasSearchFocused ? activeEl.selectionStart : null;

    mobShellEl.innerHTML = `
      <div class="mob-search-strip ${mobSearchOpen ? 'open' : ''}">
        ${SEARCH_SVG}
        <input id="mobSearchInput" type="text" value="${escapeHtml(mobQuery)}" placeholder="Filter projects, PRs, AI &amp; todos…">
        <button class="tool-ico" type="button" data-close-mob-search>✕</button>
      </div>

      ${filtered.map(p => {
        const showTodos = todosOpenIds.has(p.id);
        const openTodos = countOpenTodos(p);
        const liveAi = (p.aiSessions || []).find(s => s.status === 'running' || s.status === 'input');
        const openPrs = (p.github?.prs || []).filter(pr => pr.state === 'open' || pr.state === 'draft').length;
        return `
          <article class="ov-item ${showTodos ? 'with-todos' : ''}" style="--accent:${p.accent}">
            <div class="ov-header" data-toggle-ov-todos="${p.id}">
              <img class="ov-bg" src="${escapeHtml(p.cover)}" alt="">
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
                <span style="font-family:var(--font-mono);font-size:10px;color:var(--st-selection-border);">${escapeHtml(p.updated)}</span>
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

      ${renderMobileOverviewFooterHtml({ archivedProjects, archFilter, term, projectMatches, renderArchiveItemsListHtml })}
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

    // Minimal 4-control Bottom Thumb Row preserved intact
    mobBarEl.innerHTML = `
      <button class="mbtn ws-trigger" type="button" data-mob-sheet="ws" title="Switch Workspace">
        <span style="width:7px;height:7px;border-radius:50%;background:${ws.accent};"></span>
        <span>${escapeHtml(ws.short)} ▾</span>
      </button>

      <div class="mob-bar-right">
        <button class="mbtn ico ${allTodosShown ? 'active' : ''}" type="button" id="btnToggleAllTodos"
                title="${allTodosShown ? 'Collapse all todos' : 'Show todos for all projects'}"
                aria-label="Toggle todos across all projects">
          ${allTodosShown ? ICONS.fold0 : ICONS.fold1}
        </button>

        <button class="mbtn ico ${mobSearchOpen || mobQuery ? 'active' : ''}" type="button" data-toggle-mob-search title="Search" aria-label="Search">
          ${SEARCH_SVG}
        </button>

        <button class="mbtn" type="button" data-mob-sheet="shelf" title="Shelf">
          ${ICONS.shelf}<span>${shelvedProjects.length}</span>
        </button>
      </div>
    `;

    sheetBackdropEl.classList.toggle('open', !!sheetMode);
    if (!sheetMode) { sheetEl.innerHTML = ''; return; }

    if (sheetMode === 'ws') {
      sheetEl.innerHTML = `
        <div class="sheet-pill"></div>
        <div class="sheet-head"><span>Workspaces</span><button class="tool-ico" type="button" data-close-sheet>✕</button></div>
        ${st.workspaces.map(w => {
          const liveCount = (w.projectIds || []).filter(id => st.projects[id] && !st.projects[id].archive).length;
          return `
            <button class="sheet-opt ${w.id === ws.id ? 'current' : ''}" type="button" data-pick-ws="${w.id}">
              <span style="width:9px;height:9px;border-radius:3px;background:${w.accent};"></span>
              <strong style="flex:1;">${escapeHtml(w.name)}</strong>
              <span style="font-family:var(--font-mono);font-size:11px;color:var(--st-muted);">${liveCount}</span>
            </button>
          `;
        }).join('')}
        ${renderMobileSheetFooterHtml({ mode: 'ws', archivedProjects })}
      `;
    } else if (sheetMode === 'shelf') {
      sheetEl.innerHTML = `
        <div class="sheet-pill"></div>
        <div class="sheet-head"><span>Shelf (${shelvedProjects.length})</span><button class="tool-ico" type="button" data-close-sheet>✕</button></div>
        ${shelvedProjects.length === 0
          ? `<div style="font-size:13px;color:var(--st-muted);padding:10px 4px;">Shelf is empty.</div>`
          : shelvedProjects.map(p => `
            <button class="sheet-opt" type="button" data-unshelve-mob="${p.id}">
              <img class="sheet-thumb" src="${escapeHtml(p.cover)}" alt="">
              <div style="flex:1;min-width:0;">
                <div style="font-weight:600;">${escapeHtml(p.name)}</div>
                <div style="font-size:11.5px;color:var(--st-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.shelfNote || '')}</div>
              </div>
              <span style="font-family:var(--font-mono);font-size:11px;color:var(--st-caret);">← Open</span>
            </button>
          `).join('')}
        ${renderMobileSheetFooterHtml({ mode: 'shelf', archivedProjects })}
      `;
    }
  }

  function render(opts = {}) {
    const st = getAppState();
    applyMinimapHeight(st.minimapHeight || 42);
    const { ws, openProjects, shelvedProjects, archivedProjects } = getWorkspaceLists(st);
    const term = searchQuery.trim().toLowerCase();
    const gitMode = st.gitMode || 'seam';
    const underHdr = renderUnderHeaderHtml
      ? p => renderUnderHeaderHtml(p, { term, gitMode, openGitSeams, expandedAiIds })
      : p => (gitMode === 'seam' ? renderGitSeamHtml(p, openGitSeams.has(p.id)) : '');

    renderWorkspacesRail(archivedProjects);
    renderWorkspacePopover();

    if (centerNoticeEl) {
      centerNoticeEl.innerHTML = renderCenterTopNoticeHtml({ archivedProjects, term, projectMatches });
    }

    rowEl.innerHTML = openProjects.map((p, idx) => {
      const w = Math.max(185, Math.min(820, Number(ws.widths?.[p.id]) || 340));
      const pMatch = projectMatches(p, term);
      return `
        <article class="pcol ${term && !pMatch ? 'search-miss' : ''}" id="col-${p.id}" data-col-id="${p.id}" style="--accent:${p.accent}; --col-w:${w}px;">
          <div class="col-cover" draggable="true" data-col-drag="${p.id}" data-zoom-src="${escapeHtml(p.cover)}">
            <img class="col-cover-img" src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.name)}">
            <div class="col-cover-top">
              <div class="col-top-btns" style="margin-left:auto;">
                ${idx > 0 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|-1" title="Move left">←</button>` : ''}
                ${idx < openProjects.length - 1 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|1" title="Move right">→</button>` : ''}
                <button class="col-hdr-btn" type="button" data-shelve="${p.id}">Shelve →</button>
                <div class="col-more-wrap">
                  <button class="col-hdr-btn" type="button" data-toggle-more="${p.id}" title="Archive as Finished or Cancelled">⋯</button>
                  <div class="col-more-menu ${openMorePid === p.id ? 'open' : ''}">
                    <button class="col-more-item fin" type="button" data-archive-proj="${p.id}|finished">✓ Archive as Finished</button>
                    <button class="col-more-item can" type="button" data-archive-proj="${p.id}|cancelled">✕ Archive as Cancelled</button>
                  </div>
                </div>
              </div>
            </div>
            <div class="col-cover-bottom">
              <h2 class="col-title">${escapeHtml(p.name)}</h2>
              <span class="col-age">${escapeHtml(p.updated)}</span>
            </div>
          </div>
          ${underHdr(p)}
          <div class="col-cards" data-cards-list="${p.id}">
            ${renderColumnCardStackHtml(p, term, gitMode)}
          </div>
        </article>
        <div class="col-gutter" data-gutter-for="${p.id}" title="Drag to resize · Double-click to reset"></div>
      `;
    }).join('');

    if (pageBottomEl) {
      pageBottomEl.innerHTML = renderPageBottomHtml({ archivedProjects, archFilter, renderArchiveItemsListHtml });
    }

    renderShelf(shelvedProjects, archivedProjects);
    renderMinimap();
    renderArchiveModal(archivedProjects);
    renderGalleryLightbox();
    bindRowInteractions();
    renderMobile();

    if (opts.newlyOpenedId) {
      document.getElementById(`col-${opts.newlyOpenedId}`)?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  function bindRowInteractions() {
    const st = getAppState();
    const ws = getActiveWorkspace(st);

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
      const colId = colEl.dataset.colId;
      colEl.addEventListener('dragover', e => {
        if (draggedColId && draggedColId !== colId) {
          e.preventDefault();
          document.querySelectorAll('.col-drop-before').forEach(x => x.classList.remove('col-drop-before'));
          colEl.classList.add('col-drop-before');
        } else if (draggedCard && draggedCard.projectId !== colId) {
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
          saveState(st);
          render();
        } else if (draggedCard && draggedCard.projectId !== colId) {
          e.preventDefault();
          moveCard(st, draggedCard.projectId, draggedCard.cardId, colId, null);
          saveState(st);
          render();
        }
      });
    });

    document.querySelectorAll('[data-card]').forEach(cardEl => {
      cardEl.addEventListener('dragstart', e => {
        if (e.target.closest('button, input, textarea, select, a, form')) { e.preventDefault(); return; }
        e.stopPropagation();
        const [projectId, cardId] = cardEl.dataset.card.split('|');
        draggedColId = null;
        draggedCard = { projectId, cardId };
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
        e.preventDefault();
        e.stopPropagation();
        cardEl.classList.remove('card-drop-above');
        moveCard(st, draggedCard.projectId, draggedCard.cardId, dstPid, dstCid);
        saveState(st);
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
        saveState(st);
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
        saveState(st);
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

  function moveCard(st, srcPid, srcCid, dstPid, beforeCid) {
    const srcP = st.projects[srcPid];
    const dstP = st.projects[dstPid];
    if (!srcP || !dstP) return;
    const idx = srcP.cards.findIndex(c => c.id === srcCid);
    if (idx < 0) return;
    const [card] = srcP.cards.splice(idx, 1);
    if (!beforeCid) dstP.cards.push(card);
    else {
      const tIdx = dstP.cards.findIndex(c => c.id === beforeCid);
      dstP.cards.splice(tIdx < 0 ? dstP.cards.length : tIdx, 0, card);
    }
  }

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
    const st = getAppState();
    const startY = e.clientY;
    const startH = minimapTrackEl.getBoundingClientRect().height;
    mmHeightResizerEl.classList.add('dragging');
    const onMove = ev => { st.minimapHeight = applyMinimapHeight(startH + (ev.clientY - startY)); };
    const onUp = () => {
      mmHeightResizerEl.classList.remove('dragging');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      saveState(st);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });
  mmHeightResizerEl.addEventListener('dblclick', () => {
    const st = getAppState();
    st.minimapHeight = applyMinimapHeight(42);
    saveState(st);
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
  shelfEl.addEventListener('drop', e => {
    if (!draggedColId) return;
    e.preventDefault();
    shelfEl.classList.remove('drag-over');
    const st = getAppState();
    const ws = getActiveWorkspace(st);
    if (!ws.shelvedIds.includes(draggedColId)) ws.shelvedIds.push(draggedColId);
    saveState(st);
    render();
  });

  function applyQuickResize(variant) {
    const st = getAppState();
    const { ws, openProjects } = getWorkspaceLists(st);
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
    saveState(st);
    render();
  }

  // INLINE "+ Add todo…" FORM SUBMISSION (Desktop cards, Solo cards, and Phone With-Todos tray)
  document.addEventListener('submit', e => {
    const cardForm = e.target.closest('[data-add-todo-card]');
    if (cardForm) {
      e.preventDefault();
      const inp = cardForm.querySelector('.todo-add-input');
      const text = inp?.value.trim();
      if (!text) return;
      const key = cardForm.dataset.addTodoCard;
      const [pid, cid] = key.split('|');
      const st = getAppState();
      const p = st.projects[pid];
      const c = p?.cards?.find(x => x.id === cid);
      if (c) {
        c.raw = appendTodoToMarkdown(c.raw, text);
        p.updated = 'Just now';
        saveState(st);
        const inMob = !!cardForm.closest('#mobShell');
        render();
        // Keep focus ready for rapid entry of multiple todos
        const scope = inMob ? mobShellEl : rowEl;
        scope?.querySelector(`[data-add-todo-card="${key}"] .todo-add-input`)?.focus();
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
      const st = getAppState();
      const p = st.projects[pid];
      if (p) {
        addTodoToProject(p, text);
        saveState(st);
        render();
        mobShellEl?.querySelector(`[data-add-todo-proj="${pid}"] .todo-add-input`)?.focus();
      }
    }
  });

  document.addEventListener('keydown', e => {
    if (galLb) {
      if (e.key === 'Escape') { galLb = null; renderGalleryLightbox(); return; }
      if (e.key === 'ArrowLeft') { galLb.idx -= 1; renderGalleryLightbox(); return; }
      if (e.key === 'ArrowRight') { galLb.idx += 1; renderGalleryLightbox(); return; }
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

  document.addEventListener('click', e => {
    // Desktop Phone Simulator modal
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

    // Gallery Lightbox controls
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
    const selThumb = e.target.closest('[data-select-gal-thumb]');
    if (selThumb) {
      const [pid, idxStr] = selThumb.dataset.selectGalThumb.split('|');
      const st = getAppState();
      if (st.projects[pid]?.gallery) {
        st.projects[pid].gallery.activeIdx = Number(idxStr) || 0;
        saveState(st);
        render();
      }
      return;
    }

    // AI Conversation Row toggle
    const aiBtn = e.target.closest('[data-toggle-ai]');
    if (aiBtn) {
      const sid = aiBtn.dataset.toggleAi;
      if (expandedAiIds.has(sid)) expandedAiIds.delete(sid);
      else expandedAiIds.add(sid);
      render();
      return;
    }

    // Archive Modal & Lifecycle controls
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
      const st = getAppState();
      restoreArchivedProject(st, pid);
      saveState(st);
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
    const archAct = e.target.closest('[data-archive-proj]');
    if (archAct) {
      const [pid, status] = archAct.dataset.archiveProj.split('|');
      const st = getAppState();
      archiveProject(st, pid, status);
      openMorePid = null;
      if (soloProjectId === pid) soloProjectId = null;
      saveState(st);
      render();
      return;
    }
    if (openMorePid && !e.target.closest('.col-more-wrap')) {
      openMorePid = null;
      render();
    }

    // Prototype-specific extra click hooks
    if (onExtraClick(e, { render, setSearchOpen, openGitSeams, setArchModalOpen: v => { archModalOpen = v; render(); } })) return;

    // Phone interactions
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
      const st = getAppState();
      const { ws } = getWorkspaceLists(st);
      if (!ws.shelvedIds.includes(pid)) ws.shelvedIds.push(pid);
      soloProjectId = null;
      saveState(st);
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
      const st = getAppState();
      const { openProjects } = getWorkspaceLists(st);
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
      const st = getAppState();
      st.activeWorkspaceId = pickWs.dataset.pickWs;
      sheetMode = null;
      soloProjectId = null;
      saveState(st);
      render();
      return;
    }
    const unshelve = e.target.closest('[data-unshelve-mob]');
    if (unshelve) {
      const pid = unshelve.dataset.unshelveMob;
      const st = getAppState();
      const { ws } = getWorkspaceLists(st);
      ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== pid);
      sheetMode = null;
      saveState(st);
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

    // Standard Desktop controls
    const st = getAppState();
    const ws = getActiveWorkspace(st);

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

    const gitToggle = e.target.closest('[data-toggle-git]');
    if (gitToggle) {
      const id = gitToggle.dataset.toggleGit;
      if (openGitSeams.has(id)) openGitSeams.delete(id);
      else openGitSeams.add(id);
      render();
      return;
    }
    const gitModeBtn = e.target.closest('[data-switch-git-mode]');
    if (gitModeBtn) {
      st.gitMode = gitModeBtn.dataset.switchGitMode;
      saveState(st);
      render();
      return;
    }

    const sw = e.target.closest('[data-switch-ws]');
    if (sw) {
      st.activeWorkspaceId = sw.dataset.switchWs;
      popMode = null;
      scrollerEl.scrollLeft = 0;
      saveState(st);
      render();
      return;
    }
    if (e.target.closest('[data-ws-manage]')) { popMode = popMode === 'manage' ? null : 'manage'; renderWorkspacePopover(); return; }
    if (e.target.closest('[data-ws-new]')) { popMode = popMode === 'create' ? null : 'create'; renderWorkspacePopover(); return; }
    if (e.target.closest('[data-close-pop]')) { popMode = null; renderWorkspacePopover(); return; }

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
      saveState(st);
      render();
      return;
    }

    if (e.target.closest('[data-new-project-in-ws]')) {
      const id = uid('proj');
      const accent = MARIANA_ACCENTS[Object.keys(st.projects).length % MARIANA_ACCENTS.length].hex;
      st.projects[id] = {
        id, name: 'New Project', accent, cover: 'assets/vrtti-cover.jpg', updated: 'Just now', shelfNote: '', git: null,
        cards: [
          { id: uid('c'), format: 'md', raw: '### Where I left off\nNew project.' },
          { id: uid('c'), format: 'md', raw: '### Next up\n- [ ] First milestone' }
        ]
      };
      ws.projectIds.unshift(id);
      ws.widths[id] = 340;
      popMode = null;
      saveState(st);
      render();
      return;
    }

    if (e.target.closest('[data-create-ws-confirm]')) {
      const name = document.getElementById('newWsName')?.value.trim() || 'Workspace';
      const short = (document.getElementById('newWsShort')?.value.trim() || name.slice(0, 3)).toUpperCase();
      const accent = MARIANA_ACCENTS[st.workspaces.length % MARIANA_ACCENTS.length].hex;
      const newWs = { id: uid('ws'), short, name, accent, projectIds: ws.projectIds.slice(0, 2), shelvedIds: [], widths: {} };
      st.workspaces.push(newWs);
      st.activeWorkspaceId = newWs.id;
      popMode = null;
      saveState(st);
      render();
      return;
    }

    if (e.target.closest('[data-toggle-shelf-width]')) { shelfWide = !shelfWide; render(); return; }

    const openBtn = e.target.closest('[data-open-proj]');
    if (openBtn) {
      const pid = openBtn.dataset.openProj;
      ws.shelvedIds = (ws.shelvedIds || []).filter(id => id !== pid);
      saveState(st);
      render({ newlyOpenedId: pid });
      return;
    }

    const shelveBtn = e.target.closest('[data-shelve]');
    if (shelveBtn) {
      const pid = shelveBtn.dataset.shelve;
      ws.shelvedIds = ws.shelvedIds || [];
      if (!ws.shelvedIds.includes(pid)) ws.shelvedIds.push(pid);
      saveState(st);
      render();
      return;
    }

    const colStep = e.target.closest('[data-col-step]');
    if (colStep) {
      const [pid, dirStr] = colStep.dataset.colStep.split('|');
      const { openProjects } = getWorkspaceLists(st);
      const idx = openProjects.findIndex(p => p.id === pid);
      const other = openProjects[idx + Number(dirStr)];
      if (other) {
        const a = ws.projectIds.indexOf(pid);
        const b = ws.projectIds.indexOf(other.id);
        [ws.projectIds[a], ws.projectIds[b]] = [ws.projectIds[b], ws.projectIds[a]];
        saveState(st);
        render();
      }
      return;
    }

    const check = e.target.closest('[data-md-check]');
    if (check) {
      const [pid, cid, lineStr] = check.dataset.mdCheck.split('|');
      const p = st.projects[pid];
      const c = p?.cards?.find(x => x.id === cid);
      if (c) {
        c.raw = toggleMarkdownCheckbox(c.raw, Number(lineStr));
        p.updated = 'Just now';
        saveState(st);
        render();
      }
      return;
    }

    const initTodo = e.target.closest('[data-init-todo-card]');
    if (initTodo) {
      const key = initTodo.dataset.initTodoCard;
      const [pid, cid] = key.split('|');
      const p = st.projects[pid];
      const c = p?.cards?.find(x => x.id === cid);
      if (c) {
        c.raw = `${c.raw.trim()}\n- [ ] New todo`;
        saveState(st);
        render();
        rowEl.querySelector(`[data-add-todo-card="${key}"] .todo-add-input`)?.focus();
      }
      return;
    }

    const cardStep = e.target.closest('[data-card-step]');
    if (cardStep) {
      const [pid, cid, dirStr] = cardStep.dataset.cardStep.split('|');
      const p = st.projects[pid];
      if (p) {
        const i = p.cards.findIndex(c => c.id === cid);
        const j = i + Number(dirStr);
        if (p.cards[j]) {
          [p.cards[i], p.cards[j]] = [p.cards[j], p.cards[i]];
          saveState(st);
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
      const p = st.projects[pid];
      const c = p?.cards?.find(x => x.id === cid);
      if (c && box) {
        c.raw = box.querySelector('textarea').value;
        c.format = box.querySelector('[data-fmt]').value;
        p.updated = 'Just now';
        editingKey = null;
        saveState(st);
        render();
      }
      return;
    }

    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const [pid, cid] = delBtn.dataset.del.split('|');
      const p = st.projects[pid];
      if (p) { p.cards = p.cards.filter(c => c.id !== cid); saveState(st); render(); }
      return;
    }

    const addBtn = e.target.closest('[data-add-card]');
    if (addBtn) {
      const [pid, fmt] = addBtn.dataset.addCard.split('|');
      const p = st.projects[pid];
      if (p) {
        const nc = { id: uid('c'), format: fmt, raw: fmt === 'md' ? '### Note\n- [ ] Next step...' : fmt === 'txt' ? 'plain text...' : '<div>HTML</div>' };
        p.cards.push(nc);
        editingKey = `${p.id}|${nc.id}`;
        saveState(st);
        render();
      }
      return;
    }

    const img = e.target.closest('.snip-html img, .md-img');
    if (img && singleLightboxEl && singleLightboxImgEl) {
      singleLightboxImgEl.src = img.src;
      singleLightboxEl.classList.add('open');
    }
  });

  singleLightboxEl?.addEventListener('click', () => singleLightboxEl.classList.remove('open'));

  document.getElementById('btnReset')?.addEventListener('click', () => {
    resetAppState();
    editingKey = null;
    searchQuery = '';
    searchFieldEl.value = '';
    setSearchOpen(false);
    popMode = null;
    openMorePid = null;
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
  return { render, setSearchOpen, syncLens };
}
