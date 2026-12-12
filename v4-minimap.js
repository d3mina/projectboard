// Shared Round-4 helpers:
// 1. Mouse-wheel-over-Minimap horizontal scrolling (vertical wheel delta smoothly scrolls board left/right!)
// 2. Click & drag scrubbing on Minimap + live lens sync
// 3. Quick Layout Variant presets (Fit to Screen, Equalize 330px, Compact 235px, Wide 430px, Spotlight 1st)
// 4. Individual column gutter drag-resize (with double-click reset)

import { saveV3Projects } from './v3-shared.js';

export function syncMinimapLens(scrollerEl, lensEl) {
  const total = Math.max(1, scrollerEl.scrollWidth);
  const view = scrollerEl.clientWidth;
  const leftPct = (scrollerEl.scrollLeft / total) * 100;
  const widthPct = Math.min(100, (view / total) * 100);
  lensEl.style.left = `${leftPct.toFixed(2)}%`;
  lensEl.style.width = `${widthPct.toFixed(2)}%`;
}

// Wires wheel-to-horizontal-scroll + pointer scrub onto a minimap bar/track.
export function attachMinimapControls({
  wheelZoneEl,
  trackEl,
  scrollerEl,
  lensEl,
  allowSegmentDrag = false
}) {
  // Mouse wheel anywhere over the minimap bar translates vertical wheel delta into horizontal board scroll!
  wheelZoneEl.addEventListener('wheel', e => {
    // Allow both standard mouse wheel (deltaY) and trackpad tilt (deltaX) to pan horizontally
    const rawDelta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
    if (rawDelta === 0) return;
    e.preventDefault();
    // Normalize line-mode wheel ticks (Firefox) vs pixel-mode wheel ticks (Chromium)
    const px = e.deltaMode === 1 ? rawDelta * 36 : rawDelta * 1.35;
    scrollerEl.scrollLeft += px;
    syncMinimapLens(scrollerEl, lensEl);
  }, { passive: false });

  let scrubbing = false;
  const scrubAt = clientX => {
    const rect = trackEl.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
    scrollerEl.scrollLeft = ratio * scrollerEl.scrollWidth - scrollerEl.clientWidth / 2;
    syncMinimapLens(scrollerEl, lensEl);
  };

  trackEl.addEventListener('pointerdown', e => {
    // In Prototype J, dragging a specific segment handle reorders columns instead of scrubbing
    if (allowSegmentDrag && e.target.closest('[data-mm-drag-grip]')) return;
    if (e.button === 1) return; // Middle-click reserved for instant shelve in Proto J
    scrubbing = true;
    scrubAt(e.clientX);
    const onMove = ev => { if (scrubbing) scrubAt(ev.clientX); };
    const onUp = () => {
      scrubbing = false;
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  });

  scrollerEl.addEventListener('scroll', () => syncMinimapLens(scrollerEl, lensEl), { passive: true });
  window.addEventListener('resize', () => syncMinimapLens(scrollerEl, lensEl));
}

export function applyLayoutVariant(variant, projects, scrollerEl, gutterWidth = 14) {
  const openCols = projects.filter(p => !p.shelved);
  if (!openCols.length) return;

  if (variant === 'fit') {
    const avail = scrollerEl.clientWidth - 32 - (openCols.length * gutterWidth);
    const each = Math.max(185, Math.floor(avail / openCols.length));
    openCols.forEach(p => { p.widthPx = each; });
  } else if (variant === 'equal') {
    openCols.forEach(p => { p.widthPx = 330; });
  } else if (variant === 'compact') {
    openCols.forEach(p => { p.widthPx = 235; });
  } else if (variant === 'wide') {
    openCols.forEach(p => { p.widthPx = 435; });
  } else if (variant === 'spotlight') {
    openCols.forEach((p, idx) => { p.widthPx = idx === 0 ? 510 : 255; });
  }
  saveV3Projects(projects);
}

export function bindColumnGutters({ rowEl, state, onWidthInput, onResetRender }) {
  rowEl.querySelectorAll('[data-gutter-for]').forEach(gutter => {
    const pid = gutter.dataset.gutterFor;
    const colEl = document.getElementById(`col-${pid}`);
    const labelEl = rowEl.querySelector(`[data-w-label="${pid}"]`);
    if (!colEl) return;

    let active = false;
    let startX = 0;
    let startW = 330;

    const onMove = e => {
      if (!active) return;
      const nextW = Math.max(185, Math.min(820, Math.round(startW + (e.clientX - startX))));
      colEl.style.setProperty('--col-w', `${nextW}px`);
      if (labelEl) labelEl.textContent = `${nextW}px`;
      const p = state.projects.find(x => x.id === pid);
      if (p) p.widthPx = nextW;
      onWidthInput?.();
    };

    const finish = () => {
      if (!active) return;
      active = false;
      gutter.classList.remove('is-resizing');
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      saveV3Projects(state.projects);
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
      const p = state.projects.find(x => x.id === pid);
      if (p) {
        p.widthPx = 330;
        saveV3Projects(state.projects);
        onResetRender?.();
      }
    });
  });
}
