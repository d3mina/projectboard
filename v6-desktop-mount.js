// Shared Round-6 Desktop + Mobile-Hook Controller.
// Above 768px: renders the converged desktop experience (Discord Workspaces rail, taller resizable
// Minimap with full-height Resize Dropdown on left & Icon-only expandable Search on right, Git M+N,
// single-row resizable columns, and direct-open right Shelf).
// Below 768px (or always via responsive DOM): invokes prototype-specific mobile enhancements cleanly!

import {
  saveV6State, getActiveWorkspace, getWorkspaceLists,
  renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid,
  MARIANA_ACCENTS, RESIZE_ICONS, SEARCH_SVG,
  renderGitSeamHtml, renderGitCardHtml
} from './v6-shared.js';

export function mountV6App({
  getAppState,
  resetAppState,
  saveState = saveV6State,
  renderDesktopExtraCardsHtml = () => '',
  renderDesktopExtraHeaderBtnsHtml = () => '',
  onAfterRender = () => {},
  onMobileExtraClick = () => false
}) {
  // Hide topbar inside the 390x844 phone simulator iframe so mobile view is 100% pure app
  if (window.self !== window.top) {
    document.documentElement.classList.add('in-sim-iframe');
  }

  let shelfWide = false;
  let editingKey = null;
  let searchQuery = '';
  let searchExpanded = false;
  let ddOpen = false;
  let popMode = null;
  let draggedColId = null;
  let draggedCard = null;
  const openGitSeams = new Set(['vrtti']);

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
  const scrollerEl = document.getElementById('rowScroller');
  const rowEl = document.getElementById('singleRow');
  const shelfEl = document.getElementById('shelf');
  const lightboxEl = document.getElementById('lightbox');
  const lightboxImgEl = document.getElementById('lightboxImg');

  // Initialize static dropdown & icon-only search HTML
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
    return false;
  }

  function setSearchOpen(open) {
    searchExpanded = open || searchQuery.trim().length > 0;
    searchBoxEl.classList.toggle('is-expanded', searchExpanded);
    if (open) setTimeout(() => searchFieldEl.focus(), 20);
  }

  function renderWorkspacesRail() {
    const st = getAppState();
    const activeWs = getActiveWorkspace(st);
    wsRailEl.innerHTML = `
      ${st.workspaces.map((w, i) => `
        <div class="ws-item ${w.id === activeWs.id ? 'active' : ''}" data-ws-drop="${w.id}">
          <span class="ws-pill" style="--ws-accent:${w.accent}"></span>
          <button class="ws-btn" type="button" style="--ws-accent:${w.accent}" data-switch-ws="${w.id}"
                  title="${escapeHtml(w.name)} (${w.projectIds.length} projects) · Alt+${i + 1}">
            <span>${escapeHtml(w.short)}</span>
            <span class="ws-count-dot">${w.projectIds.length}</span>
          </button>
        </div>
      `).join('')}
      <div class="ws-sep"></div>
      <button class="ws-util-btn" type="button" data-ws-manage title="Manage projects in ${escapeHtml(activeWs.name)}">⊞</button>
      <button class="ws-util-btn" type="button" data-ws-new title="New Workspace">＋</button>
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
      wsPopoverEl.innerHTML = `
        <div class="ws-pop-title">
          <span>${escapeHtml(ws.name)} · Projects</span>
          <button class="tool-ico" type="button" data-close-pop>✕</button>
        </div>
        <div class="ws-proj-checks">
          ${Object.values(st.projects).map(p => `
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
    `;
  }

  function renderColumnCardStackHtml(p, term, gitMode) {
    const cards = p.cards || [];
    return `
      ${cards.map((card, cIdx) => {
        const key = `${p.id}|${card.id}`;
        const hit = term && card.raw.toLowerCase().includes(term);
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
                ${cIdx > 0 ? `<button class="tool-ico" type="button" data-card-step="${key}|-1">↑</button>` : ''}
                ${cIdx < cards.length - 1 ? `<button class="tool-ico" type="button" data-card-step="${key}|1">↓</button>` : ''}
                <button class="tool-ico" type="button" data-edit="${key}">✎</button>
                <button class="tool-ico" type="button" data-del="${key}">✕</button>
              </span>
            </div>
            <div class="card-body" data-dbl-edit="${key}">
              ${renderSnippet(card, p.id)}
            </div>
          </div>
        `;
      }).join('')}
      ${gitMode === 'card' ? renderGitCardHtml(p, term) : ''}
      ${renderDesktopExtraCardsHtml(p, term)}
      <div class="add-card-row">
        <button class="add-card-btn" type="button" data-add-card="${p.id}|md">+ .md</button>
        <button class="add-card-btn" type="button" data-add-card="${p.id}|txt">+ .txt</button>
        <button class="add-card-btn" type="button" data-add-card="${p.id}|html">+ .html</button>
      </div>
    `;
  }

  function render(opts = {}) {
    const st = getAppState();
    applyMinimapHeight(st.minimapHeight || 42);
    const { ws, openProjects, shelvedProjects } = getWorkspaceLists(st);
    const term = searchQuery.trim().toLowerCase();
    const gitMode = st.gitMode || 'seam';

    renderWorkspacesRail();
    renderWorkspacePopover();

    rowEl.innerHTML = openProjects.map((p, idx) => {
      const w = Math.max(185, Math.min(820, Number(ws.widths?.[p.id]) || 340));
      const pMatch = projectMatches(p, term);
      return `
        <article class="pcol ${term && !pMatch ? 'search-miss' : ''}" id="col-${p.id}" data-col-id="${p.id}" style="--accent:${p.accent}; --col-w:${w}px;">
          <div class="col-cover" draggable="true" data-col-drag="${p.id}" data-zoom-src="${escapeHtml(p.cover)}">
            <img class="col-cover-img" src="${escapeHtml(p.cover)}" alt="${escapeHtml(p.name)}">
            <div class="col-cover-top">
              <div class="col-top-btns">
                ${renderDesktopExtraHeaderBtnsHtml(p)}
                ${idx > 0 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|-1" title="Move left">←</button>` : ''}
                ${idx < openProjects.length - 1 ? `<button class="col-hdr-btn" type="button" data-col-step="${p.id}|1" title="Move right">→</button>` : ''}
                <button class="col-hdr-btn" type="button" data-shelve="${p.id}">Shelve →</button>
              </div>
            </div>
            <div class="col-cover-bottom">
              <h2 class="col-title">${escapeHtml(p.name)}</h2>
              <span class="col-age">${escapeHtml(p.updated)}</span>
            </div>
          </div>
          ${gitMode === 'seam' ? renderGitSeamHtml(p, openGitSeams.has(p.id)) : ''}
          <div class="col-cards" data-cards-list="${p.id}">
            ${renderColumnCardStackHtml(p, term, gitMode)}
          </div>
        </article>
        <div class="col-gutter" data-gutter-for="${p.id}" title="Drag to resize · Double-click to reset"></div>
      `;
    }).join('');

    renderShelf(shelvedProjects);
    renderMinimap();
    bindRowInteractions();
    onAfterRender({ st, ws, openProjects, shelvedProjects, term, gitMode, openGitSeams, renderColumnCardStackHtml });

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
        if (e.target.closest('button, input, textarea, select, a')) { e.preventDefault(); return; }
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
        if (e.target.closest('input, a, img')) return;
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

  // Minimap wheel, pointer scrub & bottom height resizer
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

  // Icon-only expandable search handlers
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

  document.addEventListener('keydown', e => {
    if (e.key === '/' && !e.target.closest('input, textarea, [contenteditable]')) {
      e.preventDefault();
      setSearchOpen(true);
    }
  });

  document.addEventListener('click', e => {
    // Desktop Phone Simulator modal toggle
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

    if (onMobileExtraClick(e, { render, setSearchOpen, openGitSeams })) return;

    const st = getAppState();
    const ws = getActiveWorkspace(st);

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
        cards: [{ id: uid('c'), format: 'md', raw: '### Where I left off\nNew project.' }]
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
    if (img) {
      lightboxImgEl.src = img.src;
      lightboxEl.classList.add('open');
    }
  });

  lightboxEl.addEventListener('click', () => lightboxEl.classList.remove('open'));

  document.getElementById('btnReset')?.addEventListener('click', () => {
    resetAppState();
    editingKey = null;
    searchQuery = '';
    searchFieldEl.value = '';
    setSearchOpen(false);
    popMode = null;
    render();
  });

  render();
  return { render, setSearchOpen, syncLens };
}
