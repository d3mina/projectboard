// Shared interactive wiring for Round-3 prototypes (G, H, I):
// card drag/edit/checkboxes, column reorder, Shelf drag-to-shelve,
// direct-open on narrow Shelf spine click, and top-icon-only Shelf width toggle.

import { toggleMarkdownCheckbox, saveV3Projects, uid } from './v3-shared.js';

export function attachCommonV3Handlers({
  getState,
  onRender,
  shelfEl,
  lightboxEl,
  lightboxImgEl
}) {
  let draggedColId = null;
  let draggedCard = null; // { projectId, cardId }

  function bindDynamicDom(boardRoot) {
    // 1. Whole-column drag from picture header or wide-shelf card
    document.querySelectorAll('[data-col-drag], [data-shelf-drag]').forEach(el => {
      el.addEventListener('dragstart', e => {
        if (e.target.closest('button')) { e.preventDefault(); return; }
        e.stopPropagation();
        draggedCard = null;
        draggedColId = el.dataset.colDrag || el.dataset.shelfDrag;
        el.closest('.pcol')?.classList.add('col-dragging');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', draggedColId);
      });
      el.addEventListener('dragend', () => {
        draggedColId = null;
        document.querySelectorAll('.col-dragging, .col-drop-before').forEach(x => {
          x.classList.remove('col-dragging', 'col-drop-before');
        });
        shelfEl.classList.remove('drag-over');
      });
    });

    boardRoot.querySelectorAll('.pcol').forEach(colEl => {
      colEl.addEventListener('dragover', e => {
        const colId = colEl.dataset.colId;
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
        const colId = colEl.dataset.colId;
        colEl.classList.remove('col-drop-before');
        const st = getState();
        if (draggedColId && draggedColId !== colId) {
          e.preventDefault();
          const sIdx = st.projects.findIndex(p => p.id === draggedColId);
          if (sIdx < 0) return;
          const [moved] = st.projects.splice(sIdx, 1);
          moved.shelved = false;
          const tIdx = st.projects.findIndex(p => p.id === colId);
          st.projects.splice(tIdx < 0 ? st.projects.length : tIdx, 0, moved);
          saveV3Projects(st.projects);
          onRender();
        } else if (draggedCard && draggedCard.projectId !== colId) {
          e.preventDefault();
          moveCard(st.projects, draggedCard.projectId, draggedCard.cardId, colId, null);
          saveV3Projects(st.projects);
          onRender();
        }
      });
    });

    // 2. Snippet card drag up/down or across columns
    boardRoot.querySelectorAll('[data-card]').forEach(cardEl => {
      cardEl.addEventListener('dragstart', e => {
        if (e.target.closest('button, input, textarea, select, a')) {
          e.preventDefault();
          return;
        }
        e.stopPropagation();
        const [projectId, cardId] = cardEl.dataset.card.split('|');
        draggedColId = null;
        draggedCard = { projectId, cardId };
        cardEl.classList.add('card-dragging');
        e.dataTransfer.effectAllowed = 'move';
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
        const st = getState();
        moveCard(st.projects, draggedCard.projectId, draggedCard.cardId, dstPid, dstCid);
        saveV3Projects(st.projects);
        onRender();
      });
    });

    // Double-click card body to edit raw snippet; double-click cover picture to zoom
    boardRoot.querySelectorAll('[data-dbl-edit]').forEach(el => {
      el.addEventListener('dblclick', e => {
        if (e.target.closest('input, a, img')) return;
        getState().editingKey = el.dataset.dblEdit;
        onRender();
      });
    });
    boardRoot.querySelectorAll('[data-zoom-src]').forEach(cov => {
      cov.addEventListener('dblclick', e => {
        if (e.target.closest('button')) return;
        lightboxImgEl.src = cov.dataset.zoomSrc;
        lightboxEl.classList.add('open');
      });
    });
  }

  function moveCard(projects, srcPid, srcCid, dstPid, beforeCid) {
    const srcP = projects.find(p => p.id === srcPid);
    const dstP = projects.find(p => p.id === dstPid);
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

  // Drop column onto Shelf (works in both narrow & wide Shelf states without auto-widening)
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
    const st = getState();
    const p = st.projects.find(x => x.id === draggedColId);
    if (p) {
      p.shelved = true;
      saveV3Projects(st.projects);
      onRender();
    }
  });

  // Delegated click events
  document.addEventListener('click', e => {
    const st = getState();

    // ONLY this top Shelf icon toggles narrow <-> wide Shelf width
    if (e.target.closest('[data-toggle-shelf-width]')) {
      st.shelfWide = !st.shelfWide;
      shelfEl.classList.toggle('is-wide', st.shelfWide);
      onRender();
      return;
    }

    // Clicking a narrow Shelf spine (or wide Shelf "← Open") directly OPENS that project!
    const openBtn = e.target.closest('[data-open-proj]');
    if (openBtn) {
      const p = st.projects.find(x => x.id === openBtn.dataset.openProj);
      if (p) {
        p.shelved = false;
        saveV3Projects(st.projects);
        onRender({ newlyOpenedId: p.id });
      }
      return;
    }

    const shelveBtn = e.target.closest('[data-shelve]');
    if (shelveBtn) {
      const p = st.projects.find(x => x.id === shelveBtn.dataset.shelve);
      if (p) {
        p.shelved = true;
        saveV3Projects(st.projects);
        onRender();
      }
      return;
    }

    const colStep = e.target.closest('[data-col-step]');
    if (colStep) {
      const [pid, dirStr] = colStep.dataset.colStep.split('|');
      const openList = st.projects.filter(p => !p.shelved);
      const i = openList.findIndex(p => p.id === pid);
      const target = openList[i + Number(dirStr)];
      if (target) {
        const a = st.projects.findIndex(p => p.id === pid);
        const b = st.projects.findIndex(p => p.id === target.id);
        [st.projects[a], st.projects[b]] = [st.projects[b], st.projects[a]];
        saveV3Projects(st.projects);
        onRender();
      }
      return;
    }

    const check = e.target.closest('[data-md-check]');
    if (check) {
      const [pid, cid, lineStr] = check.dataset.mdCheck.split('|');
      const p = st.projects.find(x => x.id === pid);
      const c = p?.cards?.find(x => x.id === cid);
      if (c) {
        c.raw = toggleMarkdownCheckbox(c.raw, Number(lineStr));
        p.updated = 'Just now';
        saveV3Projects(st.projects);
        onRender();
      }
      return;
    }

    const cardStep = e.target.closest('[data-card-step]');
    if (cardStep) {
      const [pid, cid, dirStr] = cardStep.dataset.cardStep.split('|');
      const p = st.projects.find(x => x.id === pid);
      if (p) {
        const i = p.cards.findIndex(c => c.id === cid);
        const j = i + Number(dirStr);
        if (p.cards[j]) {
          [p.cards[i], p.cards[j]] = [p.cards[j], p.cards[i]];
          saveV3Projects(st.projects);
          onRender();
        }
      }
      return;
    }

    const editBtn = e.target.closest('[data-edit]');
    if (editBtn) { st.editingKey = editBtn.dataset.edit; onRender(); return; }

    if (e.target.closest('[data-cancel-edit]')) { st.editingKey = null; onRender(); return; }

    const saveBtn = e.target.closest('[data-save-edit]');
    if (saveBtn) {
      const key = saveBtn.dataset.saveEdit;
      const [pid, cid] = key.split('|');
      const box = document.querySelector(`[data-editor="${key}"]`);
      const p = st.projects.find(x => x.id === pid);
      const c = p?.cards?.find(x => x.id === cid);
      if (c && box) {
        c.raw = box.querySelector('textarea').value;
        c.format = box.querySelector('[data-fmt]').value;
        p.updated = 'Just now';
        st.editingKey = null;
        saveV3Projects(st.projects);
        onRender();
      }
      return;
    }

    const delBtn = e.target.closest('[data-del]');
    if (delBtn) {
      const [pid, cid] = delBtn.dataset.del.split('|');
      const p = st.projects.find(x => x.id === pid);
      if (p) {
        p.cards = p.cards.filter(c => c.id !== cid);
        saveV3Projects(st.projects);
        onRender();
      }
      return;
    }

    const addBtn = e.target.closest('[data-add-card]');
    if (addBtn) {
      const [pid, fmt] = addBtn.dataset.addCard.split('|');
      const p = st.projects.find(x => x.id === pid);
      if (p) {
        const nc = {
          id: uid('c'),
          format: fmt,
          raw: fmt === 'md' ? '### Note\n- [ ] Next step...' : fmt === 'txt' ? 'plain text note...' : '<div>HTML snippet</div>'
        };
        p.cards.push(nc);
        st.editingKey = `${p.id}|${nc.id}`;
        saveV3Projects(st.projects);
        onRender();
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

  return { bindDynamicDom };
}
