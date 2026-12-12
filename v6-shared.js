// Shared Round-6 state & helpers:
// - Keeps Workspaces (dropped "Daily/This Week Focus" — clean structural workspaces: ALL, DEV, HOME)
// - Keeps BOTH Git visual modes open (N: Under-Header Sparkbar Drawer, M: In-Stack Commit Card)
//   plus subtle placeholder hooks showing where PRs / Issues can live cleanly later.
// - Full-row-height Left Resize Dropdown (Fit, Equal, Compact, Wide) + Right Icon-Only Expandable Search.

import {
  DEFAULT_V5_STATE, renderSnippet, toggleMarkdownCheckbox,
  escapeHtml, uid, MARIANA_ACCENTS, RESIZE_ICONS
} from './v5-shared.js';

export { renderSnippet, toggleMarkdownCheckbox, escapeHtml, uid, MARIANA_ACCENTS, RESIZE_ICONS };

export const V6_STORAGE_KEY = 'projectboard_v6_mobile_v1';

export function buildDefaultV6State() {
  const base = structuredClone(DEFAULT_V5_STATE);
  // Drop the "This Week / Daily Focus (ws-ship)" workspace per user direction; keep clean workspaces
  base.workspaces = [
    {
      id: 'ws-main',
      short: 'ALL',
      name: 'All Projects',
      accent: '#F9AE58',
      projectIds: ['vrtti', 'yap', 'attic', 'phonekeeb', 'relaybox', 'skymusic', 'sauna', 'unfeed', 'orthopad'],
      shelvedIds: ['skymusic', 'sauna', 'unfeed', 'orthopad'],
      widths: { vrtti: 350, yap: 350, attic: 380, phonekeeb: 330, relaybox: 330, skymusic: 330, sauna: 330, unfeed: 320, orthopad: 320 }
    },
    {
      id: 'ws-dev',
      short: 'DEV',
      name: 'Software',
      accent: '#99C794',
      projectIds: ['vrtti', 'yap', 'phonekeeb', 'unfeed', 'skymusic'],
      shelvedIds: ['unfeed'],
      widths: { vrtti: 430, yap: 410, phonekeeb: 370, skymusic: 340, unfeed: 330 }
    },
    {
      id: 'ws-home',
      short: 'HOME',
      name: 'House & Hardware',
      accent: '#6699CC',
      projectIds: ['attic', 'sauna', 'orthopad'],
      shelvedIds: [],
      widths: { attic: 470, sauna: 380, orthopad: 350 }
    }
  ];
  // Git mode preference: 'seam' (Prototype N under-header drawer) or 'card' (Prototype M in-stack card)
  base.gitMode = 'seam';
  return base;
}

export function loadV6State() {
  try {
    const raw = localStorage.getItem(V6_STORAGE_KEY);
    if (!raw) return buildDefaultV6State();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.projects) return buildDefaultV6State();
    return parsed;
  } catch {
    return buildDefaultV6State();
  }
}

export function saveV6State(st) {
  try {
    localStorage.setItem(V6_STORAGE_KEY, JSON.stringify(st));
  } catch {}
}

export function resetV6State() {
  try {
    localStorage.removeItem(V6_STORAGE_KEY);
  } catch {}
  return buildDefaultV6State();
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

export const SEARCH_SVG = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="7" cy="7" r="4.6"/><path d="M10.5 10.5L14 14"/></svg>`;

// Renders Git Option N (Under-Header Sparkbar Seam + Expandable Commits Drawer)
export function renderGitSeamHtml(p, isOpen) {
  if (!p.git) return '';
  const g = p.git;
  const latest = g.commits[0];
  const maxAct = Math.max(1, ...(g.activity14d || [1]));
  const spark = (g.activity14d || []).map(v => {
    const h = v === 0 ? 2 : Math.max(4, Math.round((v / maxAct) * 13));
    return `<i class="spark-col ${v > 0 ? 'has-c' : ''}" style="height:${h}px"></i>`;
  }).join('');

  return `
    <div class="git-seam ${isOpen ? 'open' : ''}">
      <button class="git-seam-bar" type="button" data-toggle-git="${p.id}" title="Toggle recent Git commits (${escapeHtml(g.repo)})">
        <span class="git-seam-left">
          <span class="git-seam-branch">⎇ ${escapeHtml(g.branch)}</span>
          <span class="git-seam-latest">${escapeHtml(latest?.msg || '')}</span>
        </span>
        <span class="sparkbars">${spark}</span>
        <span>${isOpen ? '▴' : '▾'}</span>
      </button>
      <div class="git-drawer">
        <div class="gd-top">
          <span>${escapeHtml(g.repo)}</span>
          <button class="tool-ico" type="button" data-switch-git-mode="card" title="Switch to In-Stack Git Card style (Option M)">⇄ Card View</button>
        </div>
        ${g.commits.slice(0, 4).map(cm => `
          <div class="gd-commit">
            <span class="gd-sha">${escapeHtml(cm.sha)}</span>
            <span class="gd-msg">${escapeHtml(cm.msg)}</span>
            <span class="gd-age">${escapeHtml(cm.age)}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// Renders Git Option M (In-Stack Commit-Graph Card)
export function renderGitCardHtml(p, term = '') {
  if (!p.git) return '';
  const g = p.git;
  const hit = term && (g.branch.toLowerCase().includes(term) || g.commits.some(c => c.msg.toLowerCase().includes(term)));
  return `
    <div class="git-card ${hit ? 'search-hit' : ''}">
      <div class="git-card-head">
        <span class="git-branch-pill">⎇ ${escapeHtml(g.branch)}</span>
        <span style="display:inline-flex;align-items:center;gap:6px;">
          <span class="git-repo-name">${escapeHtml(g.repo)}</span>
          <button class="tool-ico" type="button" data-switch-git-mode="seam" title="Switch to Under-Header Git Seam style (Option N)">⇄ Header</button>
        </span>
      </div>
      <ul class="commit-list">
        ${g.commits.slice(0, 4).map(cm => `
          <li class="commit-row">
            <i class="commit-node"></i>
            <div class="commit-main">
              <span class="commit-msg"><span class="gd-sha">${escapeHtml(cm.sha)}</span> ${escapeHtml(cm.msg)}</span>
              <span class="commit-age">${escapeHtml(cm.age)}</span>
            </div>
          </li>
        `).join('')}
      </ul>
    </div>
  `;
}

export function firstLinePreview(p) {
  const firstMd = (p.cards || []).find(c => c.format === 'md');
  if (!firstMd) return p.shelfNote || '';
  return firstMd.raw
    .replace(/^#+\s+.*$/gm, '')
    .replace(/[`*>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 88);
}

export function countOpenTodos(p) {
  return (p.cards || []).reduce((acc, c) => acc + (c.raw.match(/^[-*]\s+\[ \]/gm) || []).length, 0);
}
