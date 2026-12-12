// Shared Round-7 dataset & helpers:
// Extends Round 6 with per-project `vrttiNote` buffers (representing each project's synchronized
// note file in urza/editor) and 3-state mobile accordion helpers (0: Folded, 1: Folded + Todos, 2: Full).

import {
  buildDefaultV6State, renderSnippet, toggleMarkdownCheckbox,
  escapeHtml, uid, MARIANA_ACCENTS, RESIZE_ICONS, SEARCH_SVG,
  renderGitSeamHtml, renderGitCardHtml, firstLinePreview, countOpenTodos
} from './v6-shared.js';

export {
  renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid,
  MARIANA_ACCENTS, RESIZE_ICONS, SEARCH_SVG,
  renderGitSeamHtml, renderGitCardHtml, firstLinePreview, countOpenTodos
};

export const V7_STORAGE_KEY = 'projectboard_v7_3state_vrtti_v1';

const DEFAULT_VRTTI_NOTES = {
  vrtti: {
    file: 'projects/vrtti.md',
    synced: '12m ago',
    inboxLines: [
      'Check if Tauri 2 window-vibrancy flickers on Ubuntu Wayland fractional scale',
      'Idea: allow read-only public share link for a single age-decrypted note?'
    ],
    buffer: `# vrtti scratchpad (synced via vrtti)\n\n- Check if Tauri 2 window-vibrancy flickers on Wayland 125% scale\n- Idea: optional read-only web view for a single published note\n- Benchmark IndexedDB batch read on cold Android WebView`
  },
  yap: {
    file: 'projects/yap.md',
    synced: '2h ago',
    inboxLines: [
      'Test voice opus bitrate drop when packet loss > 12% on cellular'
    ],
    buffer: `# yap ideas\n\n- Test Opus DTX / bitrate step-down on poor LTE\n- On iOS PWA, long-press reaction picker shouldn't trigger native text loupe\n- Keep SQLite write-behind flush interval configurable in appsettings`
  },
  attic: {
    file: 'projects/attic-studio.txt',
    synced: 'Yesterday',
    inboxLines: [
      'Ask Marek if we can pull dedicated CAT6A alongside subpanel conduit',
      'velux flashing kit code: EDW MK08 2000'
    ],
    buffer: `attic studio measurements & dump\n\n- Ask Marek to pull 2x CAT6A in parallel tube before closing plasterboard\n- Velux flashing kit code: EDW MK08 2000\n- Acoustic wool thickness between rafters: 160mm + 40mm cross batten`
  },
  phonekeeb: {
    file: 'projects/phonekeeb.md',
    synced: '3d ago',
    inboxLines: [],
    buffer: `# phonekeeb dump\n\n- Compare thumb velocity curve between 60Hz and 120Hz screens\n- Try haptic tick only on outer ring boundary crossing`
  },
  relaybox: {
    file: 'projects/relaybox.md',
    synced: '6d ago',
    inboxLines: [
      'Martina mentioned accountants need automatic PDF receipt of upload timestamp'
    ],
    buffer: `# relaybox discovery notes\n\n- Uploader wants instant confirmation PDF receipt without logging in\n- Custom logo + accent color on drop page makes solo advisors look established`
  }
};

export function buildDefaultV7State() {
  const base = buildDefaultV6State();
  for (const [id, p] of Object.entries(base.projects)) {
    p.vrtti = structuredClone(DEFAULT_VRTTI_NOTES[id] || {
      file: `projects/${id}.md`,
      synced: 'Synced',
      inboxLines: [],
      buffer: `# ${p.name} scratchpad\n\nQuick ideas synced from vrtti...`
    });
  }
  return base;
}

export function loadV7State() {
  try {
    const raw = localStorage.getItem(V7_STORAGE_KEY);
    if (!raw) return buildDefaultV7State();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.projects) return buildDefaultV7State();
    return parsed;
  } catch {
    return buildDefaultV7State();
  }
}

export function saveV7State(st) {
  try {
    localStorage.setItem(V7_STORAGE_KEY, JSON.stringify(st));
  } catch {}
}

export function resetV7State() {
  try {
    localStorage.removeItem(V7_STORAGE_KEY);
  } catch {}
  return buildDefaultV7State();
}

export function getActiveWorkspace(st) {
  return st.workspaces.find(w => w.id === st.activeWorkspaceId) || st.workspaces[0];
}

export function getWorkspaceLists(st) {
  const ws = getActiveWorkspace(st);
  const shelvedSet = new Set(ws.shelvedIds || []);
  const allInWs = (ws.projectIds || []).map(id => st.projects[id]).filter(Boolean);
  return {
    ws,
    allInWs,
    openProjects: allInWs.filter(p => !shelvedSet.has(p.id)),
    shelvedProjects: allInWs.filter(p => shelvedSet.has(p.id))
  };
}

// Extracts all open (& optionally done) Markdown checkbox items across a project's cards
// for the middle Accordion state (State 1: Folded + Todos only).
export function renderProjectTodosMiddleHtml(p) {
  const rows = [];
  (p.cards || []).forEach(card => {
    if (card.format !== 'md') return;
    card.raw.split('\n').forEach((line, lineIdx) => {
      const m = line.trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (!m) return;
      const done = m[1].toLowerCase() === 'x';
      rows.push({ cardId: card.id, lineIdx, done, text: m[2] });
    });
  });

  if (!rows.length) {
    return `<div class="mid-todos-empty">No todo checkboxes yet.</div>`;
  }

  // Put open todos first, then completed todos dimmed cleanly
  const openRows = rows.filter(r => !r.done);
  const doneRows = rows.filter(r => r.done);
  const ordered = [...openRows, ...doneRows.slice(0, 2)];

  return `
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
}

// Compact SVG Icons for the Bottom Thumb Bar (3-state fold cycle, solo focus, back, shelf, note)
export const ICONS = {
  // 0: Folded (compact horizontal collapsed bars)
  fold0: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="3" width="12" height="3.5" rx="1"/><rect x="2" y="9.5" width="12" height="3.5" rx="1"/></svg>`,
  // 1: Folded + Todos (header bar + check items)
  fold1: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.2" width="12" height="3" rx="0.8"/><path d="M2.5 8.5l1.3 1.3 2.4-2.4M8.2 8.7h5.3M2.5 12.5l1.3 1.3 2.4-2.4M8.2 12.7h5.3"/></svg>`,
  // 2: Fully unfolded (expanded cards stack)
  fold2: `<svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2" width="12" height="12" rx="1.5"/><path d="M5 5.5h6M5 8.5h6M5 11.5h4"/></svg>`,
  solo: `<svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M9.5 2.5h4v4M6.5 13.5h-4v-4M13.5 2.5L9 7M2.5 13.5L7 9"/></svg>`,
  shelf: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><rect x="2" y="2.5" width="12" height="11" rx="1.5"/><path d="M6 2.5v11M10 2.5v11"/></svg>`,
  note: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3 13h3l7-7-3-3-7 7v3zM8.5 4.5l3 3"/></svg>`
};
