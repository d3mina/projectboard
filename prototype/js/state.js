// Local persistence, workspace/archive queries, markdown todo mutations, and search matching.

import { buildDefaultState, DEFAULT_THEME, THEMES } from './data.js';

export const STORAGE_KEY = 'projectboard_prototype_state';
export const THEME_STORAGE_KEY = 'projectboard_prototype_theme';
// Local project folder paths stay under their own per-browser key because disk locations
// differ across workstations, VMs, and laptops and never sync to the ProjectBoard server.
export const LOCAL_PATHS_STORAGE_KEY = 'projectboard_prototype_local_paths';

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

export function loadLocalPaths() {
  try {
    const raw = localStorage.getItem(LOCAL_PATHS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveLocalPaths(map) {
  try {
    localStorage.setItem(LOCAL_PATHS_STORAGE_KEY, JSON.stringify(map || {}));
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
}

export function resetLocalPaths() {
  try {
    localStorage.removeItem(LOCAL_PATHS_STORAGE_KEY);
  } catch {
    // Ignore storage errors in restricted browsing modes.
  }
  return {};
}

export function sanitizeSlug(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function getProjectGithubRepo(p) {
  if (!p || p.githubDisabled) return '';
  return p.github?.repo || p.git?.repo || '';
}

// Applies shared project settings (mirroring PATCH /api/projects/{slug} + PUT/DELETE .../cover).
export function updateProjectSettings(st, currentId, patch, localPaths) {
  const p = st.projects[currentId];
  if (!p) return { ok: false, error: 'Project not found.' };

  const cleanName = String(patch.name ?? '').trim();
  if (!cleanName) return { ok: false, error: 'Project name cannot be empty.' };

  const nextSlug = sanitizeSlug(patch.slug ?? currentId);
  if (!nextSlug) return { ok: false, error: 'Slug must use lowercase letters, numbers, or hyphens.' };
  if (nextSlug !== currentId && st.projects[nextSlug]) {
    return { ok: false, error: `A project with slug "${nextSlug}" already exists.` };
  }

  const wsIds = Array.isArray(patch.workspaceIds) ? patch.workspaceIds : null;
  if (wsIds && wsIds.length === 0) {
    return { ok: false, error: 'Keep the project in at least one workspace (or archive it instead).' };
  }

  p.name = cleanName;
  if (patch.accent) p.accent = patch.accent;
  if (typeof patch.cover === 'string') p.cover = patch.cover.trim();
  if (typeof patch.shelfNote === 'string') p.shelfNote = patch.shelfNote.trim();

  if (typeof patch.githubRepo === 'string') {
    const repo = patch.githubRepo.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
    if (!repo) {
      p.githubDisabled = true;
    } else {
      p.githubDisabled = false;
      if (p.git) p.git.repo = repo;
      if (p.github) p.github.repo = repo;
      if (!p.git && !p.github) {
        p.git = {
          repo,
          branch: 'main',
          commits: [{ sha: 'HEAD', msg: `Connected GitHub repository ${repo}`, age: 'now' }]
        };
      }
      p.cards = p.cards || [];
      if (p.git && !p.cards.some(c => c.kind === 'commits')) {
        p.cards.push({ id: uid('commits'), kind: 'commits', raw: '' });
      }
    }
  }

  let finalId = currentId;
  if (nextSlug !== currentId) {
    delete st.projects[currentId];
    p.id = nextSlug;
    st.projects[nextSlug] = p;
    st.workspaces.forEach(w => {
      w.projectIds = (w.projectIds || []).map(id => (id === currentId ? nextSlug : id));
      w.shelvedIds = (w.shelvedIds || []).map(id => (id === currentId ? nextSlug : id));
      if (w.widths && Object.prototype.hasOwnProperty.call(w.widths, currentId)) {
        w.widths[nextSlug] = w.widths[currentId];
        delete w.widths[currentId];
      }
    });
    if (localPaths && Object.prototype.hasOwnProperty.call(localPaths, currentId)) {
      localPaths[nextSlug] = localPaths[currentId];
      delete localPaths[currentId];
    }
    finalId = nextSlug;
  }

  if (wsIds) {
    const selected = new Set(wsIds);
    st.workspaces.forEach(w => {
      const has = (w.projectIds || []).includes(finalId);
      if (selected.has(w.id) && !has) {
        w.projectIds = w.projectIds || [];
        w.projectIds.push(finalId);
        w.widths = w.widths || {};
        if (!w.widths[finalId]) w.widths[finalId] = 340;
      } else if (!selected.has(w.id) && has) {
        w.projectIds = w.projectIds.filter(id => id !== finalId);
        w.shelvedIds = (w.shelvedIds || []).filter(id => id !== finalId);
      }
    });
  }

  p.updated = 'Just now';
  return { ok: true, id: finalId };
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
    return !p.githubDisabled && !!p.git && (
      p.git.branch.toLowerCase().includes(term) ||
      p.git.commits.some(cm => cm.msg.toLowerCase().includes(term) || cm.sha.includes(term))
    );
  }
  if (card.kind === 'prs') {
    return !p.githubDisabled && !!p.github?.prs?.some(pr => pr.title.toLowerCase().includes(term) || `#${pr.num}`.includes(term));
  }
  if (card.kind === 'issues') {
    return !p.githubDisabled && !!p.github?.issues?.some(is =>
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
