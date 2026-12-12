// Shared Round-2 dataset & lightweight txt/md/html snippet renderer.
// Uses urza/editor's Sublime Text 4 Mariana color palette and treats every
// project column purely as an ordered list of txt / md / html cards.

export const V2_STORAGE_KEY = 'projectboard_v2_mariana_v1';

export const MARIANA_ACCENTS = [
  { name: 'Green',  hex: '#99C794' },
  { name: 'Blue',   hex: '#6699CC' },
  { name: 'Orange', hex: '#F9AE58' },
  { name: 'Teal',   hex: '#5FB4B4' },
  { name: 'Pink',   hex: '#C695C6' },
  { name: 'Coral',  hex: '#F97B58' },
  { name: 'Red',    hex: '#EC5F66' },
  { name: 'Yellow', hex: '#FAC761' }
];

export const DEFAULT_V2_PROJECTS = [
  {
    id: 'vrtti',
    name: 'vrtti · editor',
    meta: 'Code · Local-first notes',
    accent: '#99C794',
    onDesk: true,
    wide: false,
    updated: '4h ago',
    stashNote: 'Ready for v0.8 desktop titlebar polish',
    cards: [
      {
        id: 'vr-img',
        format: 'html',
        raw: `<img src="assets/vrtti-cover.jpg" alt="vrtti crystal key" style="width:100%;height:132px;object-fit:cover;border-radius:6px;display:block;">`
      },
      {
        id: 'vr-status',
        format: 'md',
        raw: `### Where I left off\nAge/Ed25519 sync space conflict merge cleanly resolves offline edits. Ready to polish Tauri Linux/Windows titlebar drag region and tag \`v0.8\`.`
      },
      {
        id: 'vr-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Polish Tauri custom titlebar drag region on Wayland & Win11\n- [ ] Write simplified user guide for Sync Spaces invite flow\n- [ ] Verify zero-RTT cold boot with 2,000 encrypted notes\n- [x] Guard SQLite WAL checkpoint under concurrent push`
      },
      {
        id: 'vr-git',
        format: 'txt',
        raw: `repo: d3mina/editor (feat/tauri-titlebar)\nHEAD: fix(sync): guard WAL checkpoint during multi-device push\nboot: 38 ms cold load (target < 50 ms)`
      }
    ]
  },
  {
    id: 'yap',
    name: 'Yap',
    meta: 'Code · Community chat PWA',
    accent: '#C695C6',
    onDesk: true,
    wide: false,
    updated: 'Yesterday',
    stashNote: 'Testing 2MB vs 4MB chunk resume on 3G',
    cards: [
      {
        id: 'yap-img',
        format: 'html',
        raw: `<img src="assets/yap-cover.jpg" alt="Yap voice waveform" style="width:100%;height:132px;object-fit:cover;border-radius:6px;display:block;">`
      },
      {
        id: 'yap-status',
        format: 'md',
        raw: `### Where I left off\nOffline outbox & IndexedDB zero-RTT cache landed on \`main\`. Deciding between **2 MB** and **4 MB** chunk sizes for resumable video uploads over spotty 3G.`
      },
      {
        id: 'yap-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Test 2MB chunk resume over throttled 3G profile\n- [ ] Fix iOS Safari virtual keyboard overlap on GIF bottom sheet\n- [ ] Cut multi-arch Docker image (amd64 + arm64)\n- [x] Zero-RTT IndexedDB channel history hydration`
      },
      {
        id: 'yap-note',
        format: 'txt',
        raw: `invariant: every UI change needs both Desktop popout and <=600px Phone bottom-sheet parity.`
      }
    ]
  },
  {
    id: 'attic',
    name: 'Attic Studio & Skylight',
    meta: 'IRL · House renovation',
    accent: '#F9AE58',
    onDesk: true,
    wide: true,
    updated: '5d ago',
    stashNote: 'Waiting on Marek subpanel quote',
    cards: [
      {
        id: 'at-photos',
        format: 'html',
        raw: `<div style="display:grid;grid-template-columns:1.3fr 1fr;gap:6px;">
  <img src="assets/attic-cover.jpg" alt="Attic framing" style="width:100%;height:128px;object-fit:cover;border-radius:6px;display:block;">
  <img src="assets/attic-skylight-detail.jpg" alt="Skylight flashing" style="width:100%;height:128px;object-fit:cover;border-radius:6px;display:block;">
</div>`
      },
      {
        id: 'at-status',
        format: 'md',
        raw: `### Where I left off\nCollar ties reinforced and skylight curb framed; roofer confirmed flashing delivery Tuesday.\n\n> Blocked on **Marek (electrician)** quote for 3-circuit subpanel.`
      },
      {
        id: 'at-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Call Marek Monday morning if quote isn't in inbox\n- [ ] Order 18 sheets 15mm acoustic drywall + vapour membrane\n- [ ] Compare Natural Oak vs Smoked Oak floor oil samples in daylight\n- [x] Reinforce south rafters & collar ties around opening`
      },
      {
        id: 'at-budget',
        format: 'html',
        raw: `<div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:5px;">
  <span>Budget used: <strong>€3,420</strong> / €5,500</span>
  <span style="color:#A6ACB9;">62%</span>
</div>
<div style="height:5px;background:#22262A;border-radius:99px;overflow:hidden;margin-bottom:8px;">
  <div style="width:62%;height:100%;background:#F9AE58;"></div>
</div>
<div style="display:flex;gap:6px;align-items:center;font-size:11px;color:#A6ACB9;">
  <span>Swatches:</span>
  <span style="width:16px;height:16px;border-radius:4px;background:#d97706;display:inline-block;" title="Warm Oak"></span>
  <span style="width:16px;height:16px;border-radius:4px;background:#e7dcc8;display:inline-block;" title="Lime Plaster"></span>
  <span style="width:16px;height:16px;border-radius:4px;background:#57534e;display:inline-block;" title="Slate Flashing"></span>
</div>`
      },
      {
        id: 'at-specs',
        format: 'txt',
        raw: `Rough opening: 1160 x 1420 mm\nSpare flashing apron stored on left garage rack.`
      }
    ]
  },
  {
    id: 'phonekeeb',
    name: 'PhoneKeeb',
    meta: 'Code · Radial gesture input',
    accent: '#5FB4B4',
    onDesk: true,
    wide: false,
    updated: '3d ago',
    stashNote: 'Tuning thumb release center dead-zone',
    cards: [
      {
        id: 'pk-img',
        format: 'html',
        raw: `<img src="assets/phonekeeb-cover.jpg" alt="PhoneKeeb wheel" style="width:100%;height:132px;object-fit:cover;border-radius:6px;display:block;">`
      },
      {
        id: 'pk-status',
        format: 'md',
        raw: `### Where I left off\nBilingual Czech + English trigram scorer hits **91.4%** top-3 accuracy in \`bench.html\`. Still tuning center dead-zone radius when thumb lifts fast.`
      },
      {
        id: 'pk-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Tune dynamic dead-zone hysteresis from swipe velocity\n- [ ] Prune Czech trigram bundle below 2.5 MB gzipped\n- [ ] Record 50-phrase WPM curve on physical phone\n- [x] Build SVG radial sector trail visualizer`
      }
    ]
  },
  {
    id: 'relaybox',
    name: 'RelayBox · Client Drops',
    meta: 'Biz Idea · Validation',
    accent: '#F97B58',
    onDesk: false,
    wide: false,
    updated: '14d ago',
    stashNote: '4/6 advisor interviews done; pricing smoke test next',
    cards: [
      {
        id: 'rb-img',
        format: 'html',
        raw: `<img src="assets/relaybox-cover.jpg" alt="RelayBox concept" style="width:100%;height:132px;object-fit:cover;border-radius:6px;display:block;">`
      },
      {
        id: 'rb-status',
        format: 'md',
        raw: `### Where I left off\nInterviewed 4 tax/legal advisors — all hate client portal logins; loved *"one branded link, browser-encrypted zip"*. Pricing model still open.`
      },
      {
        id: 'rb-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Put up 1-page smoke test (€12/mo vs €59/yr)\n- [ ] DM 2 boutique law offices for 15-min workflow check\n- [x] Complete 4 accountant discovery calls`
      }
    ]
  },
  {
    id: 'skymusic',
    name: 'SkyMusic Studio',
    meta: 'Creative · 15-key harp songs',
    accent: '#6699CC',
    onDesk: false,
    wide: false,
    updated: '19d ago',
    stashNote: 'Lanterns v2 validated; set aside until winter sheet',
    cards: [
      {
        id: 'sm-img',
        format: 'html',
        raw: `<img src="assets/skymusic-cover.jpg" alt="SkyMusic clouds" style="width:100%;height:132px;object-fit:cover;border-radius:6px;display:block;">`
      },
      {
        id: 'sm-status',
        format: 'md',
        raw: `### Where I left off\n*Lanterns Over Golden Wasteland v2* passed \`skyvalidate --strict\` with 0 warnings and rendered 64-beat piano-roll slices.`
      },
      {
        id: 'sm-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Arrange winter duet motif in distinct register lanes\n- [ ] Add sustain ring-time overlay to skyrender`
      }
    ]
  },
  {
    id: 'sauna',
    name: 'Backyard Cedar Sauna',
    meta: 'IRL · Garden build',
    accent: '#FAC761',
    onDesk: false,
    wide: false,
    updated: '38d ago',
    stashNote: 'Plans done (2.4x2.1m); waiting for spring thaw',
    cards: [
      {
        id: 'sa-img',
        format: 'html',
        raw: `<img src="assets/sauna-cover.jpg" alt="Cedar sauna" style="width:100%;height:132px;object-fit:cover;border-radius:6px;display:block;">`
      },
      {
        id: 'sa-status',
        format: 'md',
        raw: `### Where I left off\n2.4m × 2.1m footprint and Harvia M3 stove clearances finalized. Set aside until frost clears in March.`
      },
      {
        id: 'sa-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Order thermo-alder bench slats in early March\n- [ ] Pour 4 corner pier footings + gravel drain pit`
      }
    ]
  },
  {
    id: 'unfeed',
    name: 'Unfeed · Calm Reader',
    meta: 'Code · Daily RSS/Nostr edition',
    accent: '#6699CC',
    onDesk: false,
    wide: false,
    updated: '27d ago',
    stashNote: 'Running stable in Docker (42 MB RAM)',
    cards: [
      {
        id: 'uf-status',
        format: 'md',
        raw: `### Where I left off\nMorning 07:00 digest running steady across 64 feeds on homeserver. Set aside while stable.`
      },
      {
        id: 'uf-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Add per-feed regex mute rules in edition TOML\n- [ ] Support NIP-23 long-form articles`
      }
    ]
  },
  {
    id: 'orthopad',
    name: 'Split Ortho Macro Pad',
    meta: 'Hardware · KiCad Rev-B',
    accent: '#99C794',
    onDesk: false,
    wide: false,
    updated: '54d ago',
    stashNote: 'Gerbers ready; batching JLCPCB shipping',
    cards: [
      {
        id: 'op-status',
        format: 'md',
        raw: `### Where I left off\nDRC passes 0 errors on \`nice!nano v2\` + rotary encoder footprint. Holding order to combine JLCPCB shipping.`
      },
      {
        id: 'op-todo',
        format: 'md',
        raw: `### Next up\n- [ ] Upload Rev-B Gerber zip with sensor board batch\n- [ ] Flash ZMK keymap with encoder scroll layer`
      }
    ]
  }
];

export const DEFAULT_DESK_PRESETS = [
  { id: 'default', name: 'Current Focus (4)', ids: ['vrtti', 'yap', 'attic', 'phonekeeb'] },
  { id: 'code',    name: 'Code Only (3)',     ids: ['vrtti', 'yap', 'phonekeeb'] },
  { id: 'weekend', name: 'House & Hardware',  ids: ['attic', 'sauna', 'orthopad'] },
  { id: 'all',     name: 'Wide Review (6)',   ids: ['vrtti', 'yap', 'attic', 'phonekeeb', 'relaybox', 'skymusic'] }
];

export function escapeHtml(str = '') {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function formatInlineMd(line) {
  let s = escapeHtml(line);
  // Images ![alt](src)
  s = s.replace(/!\[([^\]]*)\]\(([^)]+)\)/g, '<img src="$2" alt="$1" class="md-img">');
  // Links [text](url)
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  // Inline code `code`
  s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
  // Bold **text**
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  // Italic *text*
  s = s.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  return s;
}

// Lightweight zero-dependency renderer for 'md' | 'txt' | 'html' snippet cards.
// Checkbox lines keep their exact 0-based line number in data-line so clicking
// a checkbox toggles "- [ ]" <-> "- [x]" directly inside card.raw.
export function renderSnippet(card, projectId) {
  const fmt = card.format || 'md';
  const raw = String(card.raw ?? '');

  if (fmt === 'txt') {
    return `<pre class="snip-txt">${escapeHtml(raw)}</pre>`;
  }

  if (fmt === 'html') {
    return `<div class="snip-html">${raw}</div>`;
  }

  // Markdown renderer
  const lines = raw.split('\n');
  const out = [];
  let inList = false;
  let inCode = false;
  let codeBuf = [];

  const closeList = () => {
    if (inList) { out.push('</ul>'); inList = false; }
  };

  lines.forEach((line, idx) => {
    if (line.trim().startsWith('```')) {
      closeList();
      if (!inCode) { inCode = true; codeBuf = []; }
      else {
        out.push(`<pre class="snip-code"><code>${escapeHtml(codeBuf.join('\n'))}</code></pre>`);
        inCode = false;
      }
      return;
    }
    if (inCode) { codeBuf.push(line); return; }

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

    // Interactive Markdown task item: - [ ] or - [x]
    const taskMatch = trimmed.match(/^[-*]\s+\[([ xX])\]\s+(.*)$/);
    if (taskMatch) {
      if (!inList) { out.push('<ul class="md-list">'); inList = true; }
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
      if (!inList) { out.push('<ul class="md-list md-bullets">'); inList = true; }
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

// Toggle a "- [ ]" / "- [x]" checkbox on a specific line of a Markdown card
export function toggleMarkdownCheckbox(raw, lineIndex) {
  const lines = String(raw ?? '').split('\n');
  const line = lines[lineIndex];
  if (typeof line !== 'string') return raw;
  if (/\[ \]/.test(line)) lines[lineIndex] = line.replace('[ ]', '[x]');
  else if (/\[[xX]\]/.test(line)) lines[lineIndex] = line.replace(/\[[xX]\]/, '[ ]');
  return lines.join('\n');
}

export function loadV2Projects() {
  try {
    const raw = localStorage.getItem(V2_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_V2_PROJECTS);
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.length) return structuredClone(DEFAULT_V2_PROJECTS);
    return parsed;
  } catch {
    return structuredClone(DEFAULT_V2_PROJECTS);
  }
}

export function saveV2Projects(projects) {
  try {
    localStorage.setItem(V2_STORAGE_KEY, JSON.stringify(projects));
  } catch {
    // Ignore private-mode storage errors.
  }
}

export function resetV2Projects() {
  try {
    localStorage.removeItem(V2_STORAGE_KEY);
  } catch {
    // Ignore storage errors.
  }
  return structuredClone(DEFAULT_V2_PROJECTS);
}

export function uid(prefix = 'c') {
  return `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
}
