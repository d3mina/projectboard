// Board snapshot helpers, relative timestamps, workspace/archive queries, and text-todo helpers.

export function sanitizeSlug(raw) {
  return String(raw ?? '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64)
    .replace(/-$/g, '');
}

export function formatRelativeAge(isoString, { short = false } = {}) {
  if (!isoString) return '';
  const ts = Date.parse(isoString);
  if (Number.isNaN(ts)) return '';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 45) return short ? 'now' : 'Just now';
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return short ? `${mins}m` : `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return short ? `${hrs}h` : `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 30) return short ? `${days}d` : `${days}d ago`;
  const months = Math.floor(days / 30);
  if (months < 12) return short ? `${months}mo` : `${months}mo ago`;
  const years = Math.floor(months / 12);
  return short ? `${years}y` : `${years}y ago`;
}

export function createEmptySnapshot() {
  return {
    workspaces: [
      { id: 'all', short: 'ALL', name: 'All Projects', accent: '#F9AE58', autoIncludeNew: true, projects: [], shelved: [] }
    ],
    projects: {},
    archived: []
  };
}

export function normalizeSnapshot(raw) {
  if (!raw || !Array.isArray(raw.workspaces)) return createEmptySnapshot();
  return {
    workspaces: raw.workspaces.map(w => ({
      id: w.id,
      short: w.short || w.id.slice(0, 3).toUpperCase(),
      name: w.name || w.id,
      accent: w.accent || '#F9AE58',
      autoIncludeNew: Boolean(w.autoIncludeNew),
      projects: Array.isArray(w.projects) ? [...w.projects] : [],
      shelved: Array.isArray(w.shelved) ? [...w.shelved] : []
    })),
    projects: raw.projects && typeof raw.projects === 'object' ? { ...raw.projects } : {},
    archived: Array.isArray(raw.archived) ? [...raw.archived] : []
  };
}

export function getActiveWorkspace(snapshot, uiPrefs) {
  const list = snapshot.workspaces || [];
  return list.find(w => w.id === uiPrefs.activeWorkspaceId) || list[0];
}

export function getWorkspaceLists(snapshot, uiPrefs) {
  const ws = getActiveWorkspace(snapshot, uiPrefs);
  const shelvedSet = new Set(ws?.shelved || []);
  const allInWs = (ws?.projects || [])
    .map(slug => snapshot.projects[slug])
    .filter(p => p && !p.archive);
  return {
    ws,
    allInWs,
    openProjects: allInWs.filter(p => !shelvedSet.has(p.slug)),
    shelvedProjects: allInWs.filter(p => shelvedSet.has(p.slug)),
    archivedProjects: snapshot.archived || []
  };
}

export function getColWidth(uiPrefs, wsId, slug) {
  const w = Number(uiPrefs.widths?.[wsId]?.[slug]) || 340;
  return Math.max(185, Math.min(820, w));
}

export function setColWidth(uiPrefs, wsId, slug, width) {
  uiPrefs.widths = uiPrefs.widths || {};
  uiPrefs.widths[wsId] = uiPrefs.widths[wsId] || {};
  uiPrefs.widths[wsId][slug] = Math.max(185, Math.min(820, Math.round(width)));
}

export function getPrimaryTextCard(p) {
  return (p?.cards || []).find(c => c.type === 'file') || null;
}

export function firstLinePreview(p) {
  const firstText = getPrimaryTextCard(p);
  if (!firstText || !firstText.content) return p.shelfNote || '';
  return firstText.content
    .replace(/^#+\s+.*$/gm, '')
    .replace(/^[-*]\s+\[[ xX]\]\s+/gm, '')
    .replace(/[`*>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 88);
}

export function countOpenTodos(p) {
  return (p?.cards || []).reduce((acc, c) => {
    if (c.type !== 'file') return acc;
    return acc + ((c.content || '').match(/^[-*]\s+\[ \]/gm) || []).length;
  }, 0);
}

export function toggleCheckboxLine(raw, lineIndex) {
  const lines = String(raw ?? '').replace(/\r\n/g, '\n').split('\n');
  const line = lines[lineIndex];
  if (typeof line !== 'string') return raw;
  if (/\[ \]/.test(line)) lines[lineIndex] = line.replace('[ ]', '[x]');
  else if (/\[[xX]\]/.test(line)) lines[lineIndex] = line.replace(/\[[xX]\]/, '[ ]');
  return lines.join('\n');
}

export function appendTodoLine(raw, todoText) {
  const clean = String(todoText ?? '').trim();
  if (!clean) return raw;
  const normalized = String(raw ?? '').replace(/\r\n/g, '\n');
  const lines = normalized.length === 0 ? [] : normalized.split('\n');
  const newLine = `- [ ] ${clean}`;

  let lastOpenIdx = -1;
  let firstDoneIdx = -1;
  lines.forEach((ln, idx) => {
    const t = ln.trim();
    if (/^[-*]\s+\[ \]\s+/.test(t)) lastOpenIdx = idx;
    else if (firstDoneIdx === -1 && /^[-*]\s+\[[xX]\]\s+/.test(t)) firstDoneIdx = idx;
  });

  if (lastOpenIdx >= 0) lines.splice(lastOpenIdx + 1, 0, newLine);
  else if (firstDoneIdx >= 0) lines.splice(firstDoneIdx, 0, newLine);
  else if (lines.length && lines[lines.length - 1].trim() !== '') lines.push(newLine);
  else if (lines.length) lines.splice(Math.max(0, lines.length - 1), 0, newLine);
  else lines.push(newLine);

  return lines.join('\n');
}

export function cardMatchesTerm(p, card, term) {
  if (!term) return false;
  if (card.type === 'file') return (card.content || '').toLowerCase().includes(term);
  if (card.type === 'commits') {
    const g = p.githubFeed;
    return !!g && (
      (g.branch || '').toLowerCase().includes(term) ||
      (g.repo || '').toLowerCase().includes(term) ||
      (g.commits || []).some(cm => (cm.msg || '').toLowerCase().includes(term) || (cm.sha || '').includes(term))
    );
  }
  if (card.type === 'prs') {
    return !!(p.githubFeed?.prs || []).some(pr => (pr.title || '').toLowerCase().includes(term) || `#${pr.num}`.includes(term));
  }
  if (card.type === 'issues') {
    return !!(p.githubFeed?.issues || []).some(is =>
      (is.title || '').toLowerCase().includes(term) ||
      `#${is.num}`.includes(term) ||
      (is.label || '').toLowerCase().includes(term)
    );
  }
  if (card.type === 'ai') {
    return !!(p.aiSessions || []).some(s =>
      (s.title || '').toLowerCase().includes(term) || (s.summary || '').toLowerCase().includes(term)
    );
  }
  if (card.type === 'gallery') {
    return !!(p.photos || []).some(ph =>
      (ph.label || '').toLowerCase().includes(term) || (ph.caption || '').toLowerCase().includes(term)
    );
  }
  return false;
}

export function projectMatches(p, term) {
  if (!term) return true;
  if ((p.title || '').toLowerCase().includes(term)) return true;
  if ((p.slug || '').toLowerCase().includes(term)) return true;
  if ((p.shelfNote || '').toLowerCase().includes(term)) return true;
  if ((p.cards || []).some(c => cardMatchesTerm(p, c, term))) return true;
  return false;
}

export function archivedMatches(arch, term) {
  if (!term) return true;
  return (
    (arch.title || '').toLowerCase().includes(term) ||
    (arch.slug || '').toLowerCase().includes(term) ||
    (arch.archive?.summary || '').toLowerCase().includes(term) ||
    (arch.searchText || '').toLowerCase().includes(term)
  );
}

// Converts hydrated cards back into minimal project.json card entries for PATCH reordering.
export function serializeCardsForPatch(cards) {
  return (cards || []).map(c => {
    if (c.type === 'file') return { type: 'file', file: c.file };
    if (c.type === 'gallery') return { type: 'gallery', dir: c.dir || 'photos' };
    if (c.type === 'ai') return { type: 'ai', limit: c.limit || 6 };
    return { type: c.type };
  });
}
