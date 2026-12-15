// Pure HTML renderers for snippet cards, todos, Git/GitHub/AI/Gallery cards, and unified column stacks.

import { ICONS } from './data.js';
import { cardMatchesTerm, projectMatches } from './state.js';

export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatInlineMd(line) {
  let s = escapeHtml(line);
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="md-img">');
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return s;
}

// Lightweight zero-dependency renderer for 'md' | 'txt' | 'html' snippet cards.
// Checkbox lines store their 0-based line index in data-md-check to toggle directly in card.raw.
export function renderSnippet(card, projectId) {
  const fmt = card.format || 'md';
  const raw = String(card.raw ?? '');

  if (fmt === 'txt') {
    return `<pre class="snip-txt">${escapeHtml(raw)}</pre>`;
  }
  if (fmt === 'html') {
    return `<div class="snip-html">${raw}</div>`;
  }

  const lines = raw.split('\n');
  const out = [];
  let inList = false;
  let inCode = false;
  let codeBuf = [];

  const closeList = () => {
    if (inList) {
      out.push('</ul>');
      inList = false;
    }
  };

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeBuf = [];
      } else {
        out.push(`<pre class="snip-code"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        inCode = false;
      }
      return;
    }
    if (inCode) {
      codeBuf.push(line);
      return;
    }

    const trimmed = line.trim();
    if (!trimmed) {
      closeList();
      return;
    }

    if (trimmed.startsWith('### ')) {
      closeList();
      out.push(`<h4 class="md-h3">${formatInlineMd(trimmed.slice(4))}</h4>`);
      return;
    }
    if (trimmed.startsWith('## ')) {
      closeList();
      out.push(`<h3 class="md-h2">${formatInlineMd(trimmed.slice(3))}</h3>`);
      return;
    }
    if (trimmed.startsWith('# ')) {
      closeList();
      out.push(`<h2 class="md-h1">${formatInlineMd(trimmed.slice(2))}</h2>`);
      return;
    }
    if (trimmed.startsWith('> ')) {
      closeList();
      out.push(`<blockquote class="md-quote">${formatInlineMd(trimmed.slice(2))}</blockquote>`);
      return;
    }

    const taskMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
    if (taskMatch) {
      if (!inList) {
        out.push('<ul class="md-list">');
        inList = true;
      }
      const checked = taskMatch[1].toLowerCase() === 'x';
      out.push(`
        <li class="md-task ${checked ? 'is-done' : ''}">
          <label>
            <input type="checkbox" ${checked ? 'checked' : ''} data-md-check="${escapeHtml(projectId)}|${escapeHtml(card.id)}|${idx}">
            <span>${formatInlineMd(taskMatch[2])}</span>
          </label>
        </li>
      `);
      return;
    }

    const bulletMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (bulletMatch) {
      if (!inList) {
        out.push('<ul class="md-list md-bullets">');
        inList = true;
      }
      out.push(`<li>${formatInlineMd(bulletMatch[1])}</li>`);
      return;
    }

    closeList();
    out.push(`<p class="md-p">${formatInlineMd(trimmed)}</p>`);
  });

  closeList();
  if (inCode && codeBuf.length) {
    out.push(`<pre class="snip-code"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
  }
  return `<div class="snip-md">${out.join('')}</div>`;
}

export function renderCardBodyWithTodoAdd(card, projectId) {
  const html = renderSnippet(card, projectId);
  if ((card.format || 'md') !== 'md' || !/^[-*]\s+\[[ xX]\]/m.test(card.raw || '')) {
    return html;
  }
  return `
    ${html}
    <form class="todo-add-form" data-add-todo-card="${escapeHtml(projectId)}|${escapeHtml(card.id)}">
      <span class="todo-add-plus" aria-hidden="true">+</span>
      <input class="todo-add-input" type="text" placeholder="Add todo..." aria-label="Add new todo">
      <button class="todo-add-btn" type="submit">Add</button>
    </form>
  `;
}

export function renderPhoneTodosTrayHtml(p) {
  const rows = [];
  (p.cards || []).forEach(card => {
    if (card.format !== 'md') return;
    (card.raw || '').split('\n').forEach((line, lineIdx) => {
      const m = line.trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (!m) return;
      rows.push({ cardId: card.id, lineIdx, done: m[1].toLowerCase() === 'x', text: m[2] });
    });
  });

  const openRows = rows.filter(r => !r.done);
  const doneRows = rows.filter(r => r.done);
  const ordered = [...openRows, ...doneRows.slice(0, 2)];

  const listHtml = ordered.length === 0
    ? `<div class="mid-todos-empty">No todos yet.</div>`
    : `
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

  return `
    ${listHtml}
    <form class="todo-add-form phone-todo-form" data-add-todo-proj="${escapeHtml(p.id)}">
      <span class="todo-add-plus" aria-hidden="true">+</span>
      <input class="todo-add-input" type="text" placeholder="Add todo..." aria-label="Add todo to ${escapeHtml(p.name)}">
      <button class="todo-add-btn" type="submit">Add</button>
    </form>
  `;
}

function renderCommitsCardBody(p, isExpanded) {
  const g = p.git;
  if (!g?.commits?.length) return '';
  const shown = isExpanded ? g.commits.slice(0, 6) : g.commits.slice(0, 3);
  const extraCount = Math.min(3, Math.max(0, g.commits.length - 3));

  return `
    <ul class="commit-list">
      ${shown.map(cm => `
        <li class="commit-row">
          <i class="commit-node"></i>
          <div class="commit-main">
            <span class="commit-msg" title="${escapeHtml(cm.msg)}"><span class="commit-sha">${escapeHtml(cm.sha)}</span> ${escapeHtml(cm.msg)}</span>
            <span class="commit-age">${escapeHtml(cm.age)}</span>
          </div>
        </li>
      `).join('')}
    </ul>
    ${extraCount > 0 ? `
      <button class="card-expand-btn" type="button" data-toggle-card-more="${p.id}|commits">
        ${isExpanded ? '▴ Show 3 commits' : `▾ +${extraCount} more commit${extraCount > 1 ? 's' : ''}`}
      </button>
    ` : ''}
  `;
}

function renderPrsCardBody(p, isExpanded) {
  const gh = p.github;
  if (!gh?.prs?.length) return '';
  const openPrs = gh.prs.filter(pr => pr.state !== 'merged');
  const mergedPrs = gh.prs.filter(pr => pr.state === 'merged').slice(0, 3);

  return `
    <div class="gh-stack">
      ${openPrs.length === 0
        ? `<div class="gh-empty-note">No open pull requests</div>`
        : openPrs.map(pr => `
          <div class="gh-line">
            <span class="gh-pill ${pr.state === 'draft' ? 'pr-draft' : 'pr-open'}">#${pr.num}</span>
            <span class="gh-line-title" title="${escapeHtml(pr.title)}">${escapeHtml(pr.title)}</span>
            <span class="gh-line-stat">
              <span class="gh-diff-plus">+${pr.plus}</span> <span class="gh-diff-minus">−${pr.minus}</span>
              ${pr.ci === 'pass' ? ' · <span class="gh-ci-pass">✓</span>' : ''}
            </span>
          </div>
        `).join('')}

      ${isExpanded ? mergedPrs.map(pr => `
        <div class="gh-line is-merged">
          <span class="gh-pill pr-merged">✓ #${pr.num}</span>
          <span class="gh-line-title" title="${escapeHtml(pr.title)}">${escapeHtml(pr.title)}</span>
          <span class="gh-line-stat">merged ${escapeHtml(pr.age)}</span>
        </div>
      `).join('') : ''}

      ${mergedPrs.length > 0 ? `
        <button class="card-expand-btn" type="button" data-toggle-card-more="${p.id}|prs">
          ${isExpanded ? '▴ Hide merged' : `▾ Last ${mergedPrs.length} merged`}
        </button>
      ` : ''}
    </div>
  `;
}

function renderIssuesCardBody(p, isExpanded) {
  const gh = p.github;
  if (!gh?.issues?.length) return '';
  const pinned = gh.issues.filter(is => is.pinned);
  const openUnpinned = gh.issues.filter(is => !is.pinned);
  const visibleOpen = isExpanded ? openUnpinned : openUnpinned.slice(0, 3);
  const moreOpenCount = Math.max(0, openUnpinned.length - 3);

  return `
    <div class="gh-stack">
      ${pinned.map(is => `
        <div class="gh-line">
          <span class="gh-pill iss-pin">${ICONS.pin}#${is.num}</span>
          <span class="gh-line-title" title="${escapeHtml(is.title)}">${escapeHtml(is.title)}</span>
          <span class="gh-line-stat">${escapeHtml(is.label)}</span>
        </div>
      `).join('')}

      ${visibleOpen.map(is => `
        <div class="gh-line">
          <span class="gh-pill iss-open">#${is.num}</span>
          <span class="gh-line-title" title="${escapeHtml(is.title)}">${escapeHtml(is.title)}</span>
          <span class="gh-line-stat">${escapeHtml(is.age)}</span>
        </div>
      `).join('')}

      ${moreOpenCount > 0 ? `
        <button class="card-expand-btn" type="button" data-toggle-card-more="${p.id}|issues">
          ${isExpanded ? '▴ Show fewer open' : `▾ +${moreOpenCount} more open`}
        </button>
      ` : ''}
    </div>
  `;
}

function renderAiConversationsBody(p, expandedAiIds) {
  const list = p.aiSessions;
  if (!list?.length) return '';
  return `
    <div class="gh-stack gh-stack--ai">
      ${list.map(s => `
        <div class="ai-row ${expandedAiIds.has(s.id) ? 'open' : ''}">
          <button class="ai-row-btn" type="button" data-toggle-ai="${s.id}">
            <i class="ai-dot ${s.status}" title="${escapeHtml(s.status)}"></i>
            <span class="ai-row-title">${escapeHtml(s.title)}</span>
            <span class="ai-row-meta">${escapeHtml(s.source)} · ${escapeHtml(s.age)}</span>
          </button>
          <div class="ai-row-detail">
            <div>${escapeHtml(s.summary)}</div>
            <div class="ai-detail-foot">
              <span>${escapeHtml(s.agent)} · ${s.turns} turns</span>
              <span class="ai-jump-pill">↗ Open session</span>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

function renderBentoGalleryBody(p) {
  const photos = p.gallery?.photos;
  if (!photos?.length) return '';
  const [p0, p1, p2, p3] = photos;
  const hiddenMore = Math.max(0, photos.length - 4);

  return `
    <div class="gal-bento">
      <div class="gal-bento-cell main" data-open-gallery="${p.id}|0" title="${escapeHtml(p0.caption)}">
        <img src="${escapeHtml(p0.src)}" alt="${escapeHtml(p0.label)}">
        <span class="gal-bento-tag">${escapeHtml(p0.label)}</span>
      </div>
      ${p1 ? `
        <div class="gal-bento-cell" data-open-gallery="${p.id}|1" title="${escapeHtml(p1.caption)}">
          <img src="${escapeHtml(p1.src)}" alt="${escapeHtml(p1.label)}">
          <span class="gal-bento-tag">${escapeHtml(p1.label)}</span>
        </div>
      ` : ''}
      <div class="gal-bento-subgrid ${p3 ? '' : 'is-single'}">
        ${p2 ? `
          <div class="gal-bento-cell" data-open-gallery="${p.id}|2" title="${escapeHtml(p2.caption)}">
            <img src="${escapeHtml(p2.src)}" alt="${escapeHtml(p2.label)}">
          </div>
        ` : ''}
        ${p3 ? `
          <div class="gal-bento-cell" data-open-gallery="${p.id}|3" title="${escapeHtml(p3.caption)}">
            <img src="${escapeHtml(p3.src)}" alt="${escapeHtml(p3.label)}">
            ${hiddenMore > 0 ? `<div class="gal-bento-more">+${hiddenMore}</div>` : ''}
          </div>
        ` : ''}
      </div>
    </div>
  `;
}

export function renderSearchGhostHtml(archivedProjects, term) {
  if (!term) return '';
  const hits = archivedProjects.filter(p => projectMatches(p, term));
  if (!hits.length) return '';
  return `
    <div class="search-arch-ghost">
      <span class="search-arch-label">
        ${ICONS.archive}
        <span>${hits.length} matching project${hits.length > 1 ? 's' : ''} in Archive (${hits.map(h => escapeHtml(h.name)).join(', ')})</span>
      </span>
      <button class="st-btn" type="button" data-open-archive-modal>View in Archive</button>
    </div>
  `;
}

export function renderUnifiedCardStackHtml(p, { term, editingKey, expandedMoreSet, expandedAiIds }) {
  const cards = (p.cards || []).filter(card => {
    if (card.kind === 'commits') return !p.githubDisabled && !!p.git?.commits?.length;
    if (card.kind === 'prs') return !p.githubDisabled && !!p.github?.prs?.length;
    if (card.kind === 'issues') return !p.githubDisabled && !!p.github?.issues?.length;
    if (card.kind === 'ai') return !!p.aiSessions?.length;
    if (card.kind === 'gallery') return !!p.gallery?.photos?.length;
    return true;
  });

  return `
    ${cards.map((card, cIdx) => {
      const key = `${p.id}|${card.id}`;
      const hit = term && cardMatchesTerm(p, card, term);
      const stepBtns = `
        ${cIdx > 0 ? `<button class="tool-ico" type="button" data-card-step="${key}|-1" title="Move card up">↑</button>` : ''}
        ${cIdx < cards.length - 1 ? `<button class="tool-ico" type="button" data-card-step="${key}|1" title="Move card down">↓</button>` : ''}
      `;

      if (card.kind === 'commits') {
        return `
          <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${key}" data-kind="commits">
            <div class="card-chrome">
              <span class="card-grip">⠿ <span class="git-branch-pill">⎇ ${escapeHtml(p.git.branch)}</span></span>
              <span class="card-chrome-right">
                <span class="git-repo-name">${escapeHtml(p.git.repo)}</span>
                <span class="card-tools">${stepBtns}</span>
              </span>
            </div>
            ${renderCommitsCardBody(p, expandedMoreSet.has(`${p.id}|commits`))}
          </div>
        `;
      }

      if (card.kind === 'prs') {
        const openCount = p.github.prs.filter(x => x.state !== 'merged').length;
        return `
          <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${key}" data-kind="prs">
            <div class="card-chrome">
              <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.pr} Pull Requests (${openCount})</span></span>
              <span class="card-chrome-right">
                <span class="git-repo-name">${escapeHtml(p.github.repo.split('/')[1] || p.github.repo)}</span>
                <span class="card-tools">${stepBtns}</span>
              </span>
            </div>
            ${renderPrsCardBody(p, expandedMoreSet.has(`${p.id}|prs`))}
          </div>
        `;
      }

      if (card.kind === 'issues') {
        const pinCount = p.github.issues.filter(x => x.pinned).length;
        const openCount = p.github.issues.filter(x => !x.pinned).length;
        return `
          <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${key}" data-kind="issues">
            <div class="card-chrome">
              <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.issue} Issues</span></span>
              <span class="card-chrome-right">
                <span>${pinCount} pinned · ${openCount} open</span>
                <span class="card-tools">${stepBtns}</span>
              </span>
            </div>
            ${renderIssuesCardBody(p, expandedMoreSet.has(`${p.id}|issues`))}
          </div>
        `;
      }

      if (card.kind === 'ai') {
        return `
          <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${key}" data-kind="ai">
            <div class="card-chrome">
              <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.spark} AI Conversations (${p.aiSessions.length})</span></span>
              <span class="card-chrome-right">
                <span>agent API</span>
                <span class="card-tools">${stepBtns}</span>
              </span>
            </div>
            ${renderAiConversationsBody(p, expandedAiIds)}
          </div>
        `;
      }

      if (card.kind === 'gallery') {
        return `
          <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${key}" data-kind="gallery">
            <div class="card-chrome">
              <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.photo} ${escapeHtml(p.gallery.title || 'Photos')}</span></span>
              <span class="card-chrome-right">
                <span>${p.gallery.photos.length} photos</span>
                <span class="card-tools">${stepBtns}</span>
              </span>
            </div>
            ${renderBentoGalleryBody(p)}
          </div>
        `;
      }

      // Freeform snippet cards (.md / .txt / .html)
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
                <div class="card-editor-actions">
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
              ${stepBtns}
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

    <div class="add-card-row">
      <button class="add-card-btn" type="button" data-add-card="${p.id}|md">+ .md</button>
      <button class="add-card-btn" type="button" data-add-card="${p.id}|txt">+ .txt</button>
      <button class="add-card-btn" type="button" data-add-card="${p.id}|html">+ .html</button>
    </div>
  `;
}
