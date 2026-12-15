// Pure HTML renderers for the single editable text card (with checkboxes),
// GitHub feeds, AI conversations, Bento photo gallery, phone todos tray, and unified stacks.

import { ICONS } from './constants.js';
import { cardMatchesTerm, archivedMatches, formatRelativeAge } from './state.js';

export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function safeHref(url) {
  if (!url) return '';
  const s = String(url).trim();
  if (/^https?:\/\//i.test(s)) return escapeHtml(s);
  return '';
}

function formatInlineText(line) {
  let s = escapeHtml(line);
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return s;
}

// Renders .txt and .md cards with interactive "- [ ]" / "- [x]" checkboxes and readable typography.
export function renderTextContent(card, slug) {
  const raw = String(card.content ?? '');
  if ((card.format || 'txt') === 'html') {
    return `<div class="snip-html">${raw}</div>`;
  }
  if (!raw.trim()) {
    return `<div class="notes-empty-placeholder" data-edit="${escapeHtml(slug)}|${escapeHtml(card.id)}">Click to write notes or - [ ] todos...</div>`;
  }

  const lines = raw.replace(/\r\n/g, '\n').split('\n');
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
      out.push(`<h4 class="md-h3">${formatInlineText(trimmed.slice(4))}</h4>`);
      return;
    }
    if (trimmed.startsWith('## ')) {
      closeList();
      out.push(`<h3 class="md-h2">${formatInlineText(trimmed.slice(3))}</h3>`);
      return;
    }
    if (trimmed.startsWith('# ')) {
      closeList();
      out.push(`<h2 class="md-h1">${formatInlineText(trimmed.slice(2))}</h2>`);
      return;
    }
    if (trimmed.startsWith('> ')) {
      closeList();
      out.push(`<blockquote class="md-quote">${formatInlineText(trimmed.slice(2))}</blockquote>`);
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
            <input type="checkbox" ${checked ? 'checked' : ''} data-md-check="${escapeHtml(slug)}|${escapeHtml(card.file || 'notes.txt')}|${idx}">
            <span>${formatInlineText(taskMatch[2])}</span>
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
      out.push(`<li>${formatInlineText(bulletMatch[1])}</li>`);
      return;
    }

    closeList();
    out.push(`<p class="md-p">${formatInlineText(trimmed)}</p>`);
  });

  closeList();
  if (inCode && codeBuf.length) {
    out.push(`<pre class="snip-code"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
  }
  return `<div class="snip-md">${out.join('')}</div>`;
}

export function renderCardBodyWithTodoAdd(card, slug) {
  const html = renderTextContent(card, slug);
  const hasTasks = /^[-*]\s+\[[ xX]\]/m.test(card.content || '');
  if (!hasTasks) return html;

  return `
    ${html}
    <form class="todo-add-form" data-add-todo-card="${escapeHtml(slug)}|${escapeHtml(card.file || 'notes.txt')}">
      <span class="todo-add-plus" aria-hidden="true">+</span>
      <input class="todo-add-input" type="text" placeholder="Add todo..." aria-label="Add new todo">
      <button class="todo-add-btn" type="submit">Add</button>
    </form>
  `;
}

export function renderPhoneTodosTrayHtml(p) {
  const rows = [];
  (p.cards || []).forEach(card => {
    if (card.type !== 'file') return;
    (card.content || '').replace(/\r\n/g, '\n').split('\n').forEach((line, lineIdx) => {
      const m = line.trim().match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
      if (!m) return;
      rows.push({ file: card.file || 'notes.txt', lineIdx, done: m[1].toLowerCase() === 'x', text: m[2] });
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
              <input type="checkbox" ${r.done ? 'checked' : ''} data-md-check="${escapeHtml(p.slug)}|${escapeHtml(r.file)}|${r.lineIdx}">
              <span>${escapeHtml(r.text.replace(/`([^`]+)`/g, '$1'))}</span>
            </label>
          </li>
        `).join('')}
      </ul>
    `;

  return `
    ${listHtml}
    <form class="todo-add-form phone-todo-form" data-add-todo-proj="${escapeHtml(p.slug)}">
      <span class="todo-add-plus" aria-hidden="true">+</span>
      <input class="todo-add-input" type="text" placeholder="Add todo..." aria-label="Add todo to ${escapeHtml(p.title)}">
      <button class="todo-add-btn" type="submit">Add</button>
    </form>
  `;
}

function renderCommitsCardBody(p, isExpanded) {
  const g = p.githubFeed;
  if (!g) {
    return `<div class="gh-empty-note">Syncing public repo ${escapeHtml(p.github)}...</div>`;
  }
  const commits = g.commits || [];
  if (!commits.length) {
    return g.error
      ? `<div class="gh-error-note">${escapeHtml(g.error)}</div>`
      : `<div class="gh-empty-note">No commits loaded yet.</div>`;
  }

  const shown = isExpanded ? commits.slice(0, 6) : commits.slice(0, 3);
  const extraCount = Math.min(3, Math.max(0, commits.length - 3));

  return `
    <ul class="commit-list">
      ${shown.map(cm => {
        const href = safeHref(cm.url);
        const msgHtml = `<span class="commit-sha">${escapeHtml(cm.sha)}</span> ${escapeHtml(cm.msg)}`;
        return `
          <li class="commit-row">
            <i class="commit-node"></i>
            <div class="commit-main">
              <span class="commit-msg" title="${escapeHtml(cm.msg)}">
                ${href ? `<a class="gh-link" href="${href}" target="_blank" rel="noopener">${msgHtml}</a>` : msgHtml}
              </span>
              <span class="commit-age">${escapeHtml(formatRelativeAge(cm.committedAt, { short: true }))}</span>
            </div>
          </li>
        `;
      }).join('')}
    </ul>
    ${extraCount > 0 ? `
      <button class="card-expand-btn" type="button" data-toggle-card-more="${escapeHtml(p.slug)}|commits">
        ${isExpanded ? '▴ Show 3 commits' : `▾ +${extraCount} more commit${extraCount > 1 ? 's' : ''}`}
      </button>
    ` : ''}
    ${g.error ? `<div class="gh-error-note">${escapeHtml(g.error)}</div>` : ''}
  `;
}

function renderPrsCardBody(p, isExpanded) {
  const prs = p.githubFeed?.prs || [];
  if (!prs.length) return '';
  const openPrs = prs.filter(pr => pr.state !== 'merged');
  const mergedPrs = prs.filter(pr => pr.state === 'merged').slice(0, 3);

  return `
    <div class="gh-stack">
      ${openPrs.length === 0
        ? `<div class="gh-empty-note">No open pull requests</div>`
        : openPrs.map(pr => {
          const href = safeHref(pr.url);
          const hasDiff = typeof pr.plus === 'number' && typeof pr.minus === 'number';
          return `
            <div class="gh-line">
              <span class="gh-pill ${pr.state === 'draft' ? 'pr-draft' : 'pr-open'}">#${pr.num}</span>
              <span class="gh-line-title" title="${escapeHtml(pr.title)}">
                ${href ? `<a class="gh-link" href="${href}" target="_blank" rel="noopener">${escapeHtml(pr.title)}</a>` : escapeHtml(pr.title)}
              </span>
              <span class="gh-line-stat">
                ${hasDiff ? `<span class="gh-diff-plus">+${pr.plus}</span> <span class="gh-diff-minus">-${pr.minus}</span>` : escapeHtml(formatRelativeAge(pr.updatedAt, { short: true }))}
                ${pr.ci === 'pass' ? ' · <span class="gh-ci-pass">✓</span>' : ''}
              </span>
            </div>
          `;
        }).join('')}

      ${isExpanded ? mergedPrs.map(pr => {
        const href = safeHref(pr.url);
        return `
          <div class="gh-line is-merged">
            <span class="gh-pill pr-merged">✓ #${pr.num}</span>
            <span class="gh-line-title" title="${escapeHtml(pr.title)}">
              ${href ? `<a class="gh-link" href="${href}" target="_blank" rel="noopener">${escapeHtml(pr.title)}</a>` : escapeHtml(pr.title)}
            </span>
            <span class="gh-line-stat">merged ${escapeHtml(formatRelativeAge(pr.updatedAt, { short: true }))}</span>
          </div>
        `;
      }).join('') : ''}

      ${mergedPrs.length > 0 ? `
        <button class="card-expand-btn" type="button" data-toggle-card-more="${escapeHtml(p.slug)}|prs">
          ${isExpanded ? '▴ Hide merged' : `▾ Last ${mergedPrs.length} merged`}
        </button>
      ` : ''}
    </div>
  `;
}

function renderIssuesCardBody(p, isExpanded) {
  const issues = p.githubFeed?.issues || [];
  if (!issues.length) return '';
  const pinned = issues.filter(is => is.pinned);
  const openUnpinned = issues.filter(is => !is.pinned);
  const visibleOpen = isExpanded ? openUnpinned : openUnpinned.slice(0, 3);
  const moreOpenCount = Math.max(0, openUnpinned.length - 3);

  return `
    <div class="gh-stack">
      ${pinned.map(is => {
        const href = safeHref(is.url);
        return `
          <div class="gh-line">
            <span class="gh-pill iss-pin">${ICONS.pin}#${is.num}</span>
            <span class="gh-line-title" title="${escapeHtml(is.title)}">
              ${href ? `<a class="gh-link" href="${href}" target="_blank" rel="noopener">${escapeHtml(is.title)}</a>` : escapeHtml(is.title)}
            </span>
            <span class="gh-line-stat">${escapeHtml(is.label || '')}</span>
          </div>
        `;
      }).join('')}

      ${visibleOpen.map(is => {
        const href = safeHref(is.url);
        return `
          <div class="gh-line">
            <span class="gh-pill iss-open">#${is.num}</span>
            <span class="gh-line-title" title="${escapeHtml(is.title)}">
              ${href ? `<a class="gh-link" href="${href}" target="_blank" rel="noopener">${escapeHtml(is.title)}</a>` : escapeHtml(is.title)}
            </span>
            <span class="gh-line-stat">${escapeHtml(formatRelativeAge(is.createdAt, { short: true }))}</span>
          </div>
        `;
      }).join('')}

      ${moreOpenCount > 0 ? `
        <button class="card-expand-btn" type="button" data-toggle-card-more="${escapeHtml(p.slug)}|issues">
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
      ${list.map(s => {
        const href = safeHref(s.sessionUrl);
        return `
          <div class="ai-row ${expandedAiIds.has(s.id) ? 'open' : ''}">
            <button class="ai-row-btn" type="button" data-toggle-ai="${escapeHtml(s.id)}">
              <i class="ai-dot ${escapeHtml(s.status || 'done')}" title="${escapeHtml(s.status || 'done')}"></i>
              <span class="ai-row-title">${escapeHtml(s.title)}</span>
              <span class="ai-row-meta">${escapeHtml(s.source || 'agent')} · ${escapeHtml(formatRelativeAge(s.updatedAt, { short: true }))}</span>
            </button>
            <div class="ai-row-detail">
              <div>${escapeHtml(s.summary || '')}</div>
              <div class="ai-detail-foot">
                <span>${escapeHtml(s.agent || 'Agent')} · ${Number(s.turns) || 0} turns</span>
                ${href ? `<a class="ai-jump-pill" href="${href}" target="_blank" rel="noopener">↗ Open session</a>` : ''}
              </div>
            </div>
          </div>
        `;
      }).join('')}
    </div>
  `;
}

function renderBentoGalleryBody(p) {
  const photos = p.photos || [];
  if (!photos.length) return '';
  const [p0, p1, p2, p3] = photos;
  const hiddenMore = Math.max(0, photos.length - 4);

  return `
    <div class="gal-bento">
      <div class="gal-bento-cell main" data-open-gallery="${escapeHtml(p.slug)}|0" title="${escapeHtml(p0.caption)}">
        <img src="${escapeHtml(p0.url)}" alt="${escapeHtml(p0.label)}">
        <span class="gal-bento-tag">${escapeHtml(p0.label)}</span>
      </div>
      ${p1 ? `
        <div class="gal-bento-cell" data-open-gallery="${escapeHtml(p.slug)}|1" title="${escapeHtml(p1.caption)}">
          <img src="${escapeHtml(p1.url)}" alt="${escapeHtml(p1.label)}">
          <span class="gal-bento-tag">${escapeHtml(p1.label)}</span>
        </div>
      ` : ''}
      ${p2 ? `
        <div class="gal-bento-subgrid ${p3 ? '' : 'is-single'}">
          <div class="gal-bento-cell" data-open-gallery="${escapeHtml(p.slug)}|2" title="${escapeHtml(p2.caption)}">
            <img src="${escapeHtml(p2.url)}" alt="${escapeHtml(p2.label)}">
          </div>
          ${p3 ? `
            <div class="gal-bento-cell" data-open-gallery="${escapeHtml(p.slug)}|3" title="${escapeHtml(p3.caption)}">
              <img src="${escapeHtml(p3.url)}" alt="${escapeHtml(p3.label)}">
              ${hiddenMore > 0 ? `<div class="gal-bento-more">+${hiddenMore}</div>` : ''}
            </div>
          ` : ''}
        </div>
      ` : ''}
    </div>
  `;
}

export function renderSearchGhostHtml(archivedProjects, term) {
  if (!term) return '';
  const hits = archivedProjects.filter(a => archivedMatches(a, term));
  if (!hits.length) return '';
  return `
    <div class="search-arch-ghost">
      <span class="search-arch-label">
        ${ICONS.archive}
        <span>${hits.length} matching project${hits.length > 1 ? 's' : ''} in Archive (${hits.map(h => escapeHtml(h.title)).join(', ')})</span>
      </span>
      <button class="st-btn" type="button" data-open-archive-modal>View in Archive</button>
    </div>
  `;
}

export function renderUnifiedCardStackHtml(p, { term, editingKey, expandedMoreSet, expandedAiIds, refreshingGithubSlugs }) {
  const cards = (p.cards || []).filter(card => {
    if (card.type === 'commits') return Boolean(p.github);
    if (card.type === 'prs') return Boolean(p.github && p.githubFeed?.prs?.length);
    if (card.type === 'issues') return Boolean(p.github && p.githubFeed?.issues?.length);
    if (card.type === 'ai') return Boolean(p.aiSessions?.length);
    if (card.type === 'gallery') return Boolean(p.photos?.length);
    return card.type === 'file';
  });

  return cards.map((card, cIdx) => {
    const key = `${p.slug}|${card.id}`;
    const hit = term && cardMatchesTerm(p, card, term);
    const stepBtns = `
      ${cIdx > 0 ? `<button class="tool-ico" type="button" data-card-step="${escapeHtml(key)}|-1" title="Move card up">↑</button>` : ''}
      ${cIdx < cards.length - 1 ? `<button class="tool-ico" type="button" data-card-step="${escapeHtml(key)}|1" title="Move card down">↓</button>` : ''}
    `;

    if (card.type === 'commits') {
      const branch = p.githubFeed?.branch || 'main';
      const isRefreshing = refreshingGithubSlugs?.has(p.slug);
      return `
        <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${escapeHtml(key)}" data-kind="commits">
          <div class="card-chrome">
            <span class="card-grip">⠿ <span class="git-branch-pill">⎇ ${escapeHtml(branch)}</span></span>
            <span class="card-chrome-right">
              <a class="git-repo-name gh-link" href="https://github.com/${escapeHtml(p.github)}" target="_blank" rel="noopener">${escapeHtml(p.github)}</a>
              <span class="card-tools">
                <button class="tool-ico" type="button" data-refresh-gh="${escapeHtml(p.slug)}" title="Refresh GitHub feed">${isRefreshing ? '…' : '↻'}</button>
                ${stepBtns}
              </span>
            </span>
          </div>
          ${renderCommitsCardBody(p, expandedMoreSet.has(`${p.slug}|commits`))}
        </div>
      `;
    }

    if (card.type === 'prs') {
      const openCount = (p.githubFeed?.prs || []).filter(x => x.state !== 'merged').length;
      return `
        <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${escapeHtml(key)}" data-kind="prs">
          <div class="card-chrome">
            <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.pr} Pull Requests (${openCount})</span></span>
            <span class="card-chrome-right">
              <span class="git-repo-name">${escapeHtml(p.github.split('/')[1] || p.github)}</span>
              <span class="card-tools">${stepBtns}</span>
            </span>
          </div>
          ${renderPrsCardBody(p, expandedMoreSet.has(`${p.slug}|prs`))}
        </div>
      `;
    }

    if (card.type === 'issues') {
      const issues = p.githubFeed?.issues || [];
      const pinCount = issues.filter(x => x.pinned).length;
      const openCount = issues.filter(x => !x.pinned).length;
      const countLabel = pinCount > 0 ? `${pinCount} pinned · ${openCount} open` : `${openCount} open`;
      return `
        <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${escapeHtml(key)}" data-kind="issues">
          <div class="card-chrome">
            <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.issue} Issues</span></span>
            <span class="card-chrome-right">
              <span>${countLabel}</span>
              <span class="card-tools">${stepBtns}</span>
            </span>
          </div>
          ${renderIssuesCardBody(p, expandedMoreSet.has(`${p.slug}|issues`))}
        </div>
      `;
    }

    if (card.type === 'ai') {
      return `
        <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${escapeHtml(key)}" data-kind="ai">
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

    if (card.type === 'gallery') {
      return `
        <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${escapeHtml(key)}" data-kind="gallery">
          <div class="card-chrome">
            <span class="card-grip">⠿ <span class="card-kind-label">${ICONS.photo} Photos</span></span>
            <span class="card-chrome-right">
              <span>${p.photos.length} photo${p.photos.length === 1 ? '' : 's'}</span>
              <span class="card-tools">
                <button class="tool-ico" type="button" data-add-photos="${escapeHtml(p.slug)}" title="Upload photos">+</button>
                ${stepBtns}
              </span>
            </span>
          </div>
          ${renderBentoGalleryBody(p)}
        </div>
      `;
    }

    // Editable text card (.txt default in v1, supports "- [ ]" checkboxes)
    const hasTasks = /^[-*]\s+\[[ xX]\]/m.test(card.content || '');
    if (editingKey === key) {
      return `
        <div class="snip-card">
          <div class="card-editor" data-editor="${escapeHtml(key)}" data-editor-file="${escapeHtml(card.file || 'notes.txt')}">
            <textarea spellcheck="false" placeholder="Write notes or - [ ] todos...">${escapeHtml(card.content || '')}</textarea>
            <div class="card-editor-bar">
              <span class="fmt-tag">${escapeHtml(card.file || 'notes.txt')}</span>
              <div class="card-editor-actions">
                <button class="st-btn" type="button" data-cancel-edit>Cancel</button>
                <button class="st-btn is-active" type="button" data-save-edit="${escapeHtml(key)}">Save</button>
              </div>
            </div>
          </div>
        </div>
      `;
    }

    return `
      <div class="snip-card ${hit ? 'search-hit' : ''}" draggable="true" data-card="${escapeHtml(key)}">
        <div class="card-chrome">
          <span class="card-grip">⠿ <span class="fmt-tag">${escapeHtml(card.file || 'notes.txt')}</span></span>
          <span class="card-tools">
            ${!hasTasks ? `<button class="tool-ico" type="button" data-init-todo-card="${escapeHtml(key)}" title="Start checklist">+☑</button>` : ''}
            ${stepBtns}
            <button class="tool-ico" type="button" data-edit="${escapeHtml(key)}" title="Edit text">✎</button>
          </span>
        </div>
        <div class="card-body" data-dbl-edit="${escapeHtml(key)}">
          ${renderCardBodyWithTodoAdd(card, p.slug)}
        </div>
      </div>
    `;
  }).join('');
}
