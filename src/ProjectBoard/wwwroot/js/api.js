// Thin REST API client over the ASP.NET Core Minimal API.

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

async function request(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'same-origin',
    ...options
  });

  if (res.status === 401) {
    if (unauthorizedHandler) unauthorizedHandler();
    let errMsg = 'Unauthorized.';
    try {
      const data = await res.json();
      if (data?.error) errMsg = data.error;
    } catch {}
    const err = new Error(errMsg);
    err.status = 401;
    throw err;
  }

  const ct = res.headers.get('content-type') || '';
  const body = ct.includes('application/json') ? await res.json() : await res.text();
  if (!res.ok) {
    const msg = (body && typeof body === 'object' && body.error) ? body.error : `Request failed (${res.status})`;
    const err = new Error(msg);
    err.status = res.status;
    throw err;
  }
  return body;
}

function jsonBody(method, payload) {
  return {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  };
}

export const api = {
  authStatus: () => request('/api/auth/status'),
  login: token => request('/api/auth/login', jsonBody('POST', { token })),
  logout: () => request('/api/auth/logout', { method: 'POST' }),

  getBoard: () => request('/api/board'),
  getProject: slug => request(`/api/projects/${encodeURIComponent(slug)}`),

  createWorkspace: payload => request('/api/workspaces', jsonBody('POST', payload)),
  patchWorkspace: (id, payload) => request(`/api/workspaces/${encodeURIComponent(id)}`, jsonBody('PATCH', payload)),
  shelveProject: (wsId, slug) => request(`/api/workspaces/${encodeURIComponent(wsId)}/shelve/${encodeURIComponent(slug)}`, { method: 'POST' }),
  openProject: (wsId, slug) => request(`/api/workspaces/${encodeURIComponent(wsId)}/open/${encodeURIComponent(slug)}`, { method: 'POST' }),
  deleteWorkspace: id => request(`/api/workspaces/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  createProject: payload => request('/api/projects', jsonBody('POST', payload)),
  patchProject: (slug, payload) => request(`/api/projects/${encodeURIComponent(slug)}`, jsonBody('PATCH', payload)),
  archiveProject: (slug, payload) => request(`/api/projects/${encodeURIComponent(slug)}/archive`, jsonBody('POST', payload)),
  restoreProject: (slug, workspaceId) => request(
    `/api/projects/${encodeURIComponent(slug)}/restore${workspaceId ? `?workspaceId=${encodeURIComponent(workspaceId)}` : ''}`,
    { method: 'POST' }
  ),

  saveFile: (slug, filename, content) => request(
    `/api/projects/${encodeURIComponent(slug)}/files/${encodeURIComponent(filename)}`,
    jsonBody('PUT', { content })
  ),
  addTodo: (slug, text, file) => request(
    `/api/projects/${encodeURIComponent(slug)}/todos`,
    jsonBody('POST', { text, file })
  ),
  toggleTodo: (slug, lineIndex, file) => request(
    `/api/projects/${encodeURIComponent(slug)}/todos`,
    jsonBody('PATCH', { lineIndex, file })
  ),

  uploadCover: (slug, file) => {
    const fd = new FormData();
    fd.append('file', file);
    return request(`/api/projects/${encodeURIComponent(slug)}/cover`, { method: 'PUT', body: fd });
  },
  deleteCover: slug => request(`/api/projects/${encodeURIComponent(slug)}/cover`, { method: 'DELETE' }),

  uploadPhotos: (slug, files) => {
    const fd = new FormData();
    Array.from(files).forEach(f => fd.append('files', f));
    return request(`/api/projects/${encodeURIComponent(slug)}/photos`, { method: 'POST', body: fd });
  },
  deletePhoto: (slug, filename) => request(
    `/api/projects/${encodeURIComponent(slug)}/photos/${encodeURIComponent(filename)}`,
    { method: 'DELETE' }
  ),

  refreshGithub: slug => request(`/api/projects/${encodeURIComponent(slug)}/github/refresh`, { method: 'POST' })
};
