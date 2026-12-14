// Local persistence, workspace/archive queries, markdown todo mutations, and search matching.

import { buildDefaultState, DEFAULT_THEME, THEMES } from './data.js';

export const STORAGE_KEY = 'projectboard_prototype_state';
export const THEME_STORAGE_KEY = 'projectboard_prototype_theme';

export function resolveThemeId(id) {
  return THEMES.some(t => t.id === id) ? id : DEFAULT_THEME;
}

export function loadTheme() {
  try {
    return resolveThemeId(localStorage.getItem(THEME_STORAGE_KEY));
  } catch {
    return DEFAULT_THEME;
  }
}

export function saveTheme(themeId) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, resolveThemeId(themeId));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function uid(prefix = 'c') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildDefaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.workspaces) || !parsed.projects) return buildDefaultState();
    return parsed;
  } catch {
    return buildDefaultState();
  }
}

export function saveState(st) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(st));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function resetState() {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  return buildDefaultState();
}

export function getActiveWorkspace(st) {
  return st.workspaces.find(w => w.id === st.activeWorkspaceId) || st.workspaces[0];
}

// Archived projects are strictly excluded from active workspace columns and shelf spines
// so they consume zero active board real estate.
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

// Specialty cards ('commits', 'prs', 'issues', 'ai', 'gallery') do not carry Markdown `raw` text,
// so guard `c.raw` safely when counting open "- [ ]" checkboxes.
export function countOpenTodos(p) {
  return (p.cards || []).reduce((acc, c) => acc + ((c.raw || '').match(/^[-*]\s+\[ \]/gm) || []).length, 0);
}

export function toggleMarkdownCheckbox(raw, lineIndex) {
  const lines = String(raw ?? '').split('\n');
  const line = lines[lineIndex];
  if (typeof line !== 'string') return raw;
  if (/\[ \]/.test(line)) lines[lineIndex] = line.replace('[ ]', '[x]');
  else if (/\[[xX]\]/.test(line)) lines[lineIndex] = line.replace(/\[[xX]\]/, '[ ]');
  return lines.join('\n');
}

// Inserts a new "- [ ] <text>" line right after the last open task (above completed tasks)
// so new todos stay grouped with active items.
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
  } else if (lines.length && lines[lines.length - 1].trim() !== '') {
    lines.push(newLine);
  } else {
    lines.splice(Math.max(0, lines.length - 1), 0, newLine);
  }
  return lines.join('\n');
}

export function addTodoToProject(project, todoText) {
  const clean = String(todoText ?? '').trim();
  if (!clean || !project) return null;
  project.cards = project.cards || [];
  let target = project.cards.find(c => c.format === 'md' && /^[-*]\s+\[[ xX]\]/m.test(c.raw || ''));
  if (!target) {
    target = { id: uid('todo'), format: 'md', raw: `### Next up\n- [ ] ${clean}` };
    project.cards.push(target);
  } else {
    target.raw = appendTodoToMarkdown(target.raw, clean);
  }
  project.updated = 'Just now';
  return target.id;
}

export function archiveProject(st, projectId, status = 'finished', outcome = '') {
  const p = st.projects[projectId];
  if (!p) return;
  const fallbackOutcome = firstLinePreview(p) || p.shelfNote || (status === 'finished' ? 'Completed.' : 'Cancelled.');
  p.archive = {
    status,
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

export function moveCard(st, srcPid, srcCid, dstPid, beforeCid) {
  const srcP = st.projects[srcPid];
  const dstP = st.projects[dstPid];
  if (!srcP || !dstP) return;
  const idx = srcP.cards.findIndex(c => c.id === srcCid);
  if (idx < 0) return;
  // Repo/API-bound cards reorder within their own column; freeform snippet cards move across projects.
  if (srcPid !== dstPid && srcP.cards[idx].kind) return;
  const [card] = srcP.cards.splice(idx, 1);
  if (!beforeCid) {
    dstP.cards.push(card);
  } else {
    const tIdx = dstP.cards.findIndex(c => c.id === beforeCid);
    dstP.cards.splice(tIdx < 0 ? dstP.cards.length : tIdx, 0, card);
  }
}

export function cardMatchesTerm(p, card, term) {
  if (!term) return false;
  if (!card.kind) return (card.raw || '').toLowerCase().includes(term);
  if (card.kind === 'commits') {
    return !!p.git && (
      p.git.branch.toLowerCase().includes(term) ||
      p.git.commits.some(cm => cm.msg.toLowerCase().includes(term) || cm.sha.includes(term))
    );
  }
  if (card.kind === 'prs') {
    return !!p.github?.prs?.some(pr => pr.title.toLowerCase().includes(term) || `#${pr.num}`.includes(term));
  }
  if (card.kind === 'issues') {
    return !!p.github?.issues?.some(is =>
      is.title.toLowerCase().includes(term) ||
      `#${is.num}`.includes(term) ||
      (is.label || '').toLowerCase().includes(term)
    );
  }
  if (card.kind === 'ai') {
    return !!(p.aiSessions || []).some(s =>
      s.title.toLowerCase().includes(term) || s.summary.toLowerCase().includes(term)
    );
  }
  if (card.kind === 'gallery') {
    return !!(p.gallery?.photos || []).some(ph =>
      ph.label.toLowerCase().includes(term) || ph.caption.toLowerCase().includes(term)
    );
  }
  return false;
}

export function projectMatches(p, term) {
  if (!term) return true;
  if (p.name.toLowerCase().includes(term)) return true;
  if ((p.cards || []).some(c => cardMatchesTerm(p, c, term))) return true;
  if (p.archive && (p.archive.outcome || '').toLowerCase().includes(term)) return true;
  return false;
}
