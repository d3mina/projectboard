// Per-device preferences (localStorage) and zero-RTT board snapshot cache (IndexedDB).

import { DEFAULT_THEME, THEMES } from './constants.js';

export const THEME_STORAGE_KEY = 'projectboard_theme';
export const UI_PREFS_STORAGE_KEY = 'projectboard_ui_prefs';
// Per-device project disk paths stay strictly local to this browser and never sync to the server.
export const LOCAL_PATHS_STORAGE_KEY = 'projectboard_local_paths';

const IDB_NAME = 'projectboard_cache_v1';
const IDB_STORE = 'snapshots';
const SNAPSHOT_KEY = 'board';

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
  } catch {}
}

export function loadUiPrefs() {
  try {
    const raw = localStorage.getItem(UI_PREFS_STORAGE_KEY);
    if (!raw) return { activeWorkspaceId: 'all', minimapHeight: 42, shelfWide: false, widths: {} };
    const parsed = JSON.parse(raw);
    return {
      activeWorkspaceId: typeof parsed.activeWorkspaceId === 'string' ? parsed.activeWorkspaceId : 'all',
      minimapHeight: Number(parsed.minimapHeight) || 42,
      shelfWide: Boolean(parsed.shelfWide),
      widths: parsed.widths && typeof parsed.widths === 'object' ? parsed.widths : {}
    };
  } catch {
    return { activeWorkspaceId: 'all', minimapHeight: 42, shelfWide: false, widths: {} };
  }
}

export function saveUiPrefs(prefs) {
  try {
    localStorage.setItem(UI_PREFS_STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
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
  } catch {}
}

function openCacheDb() {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadCachedBoard() {
  try {
    const db = await openCacheDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(SNAPSHOT_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function saveCachedBoard(snapshot) {
  try {
    const db = await openCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(snapshot, SNAPSHOT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}

export async function clearCachedBoard() {
  try {
    const db = await openCacheDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(SNAPSHOT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {}
}
