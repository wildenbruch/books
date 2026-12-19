// Two-way sync between IndexedDB and a "Books App" folder in the user's Google Drive.
//
//   Books App/library.json      all books (incl. deletion tombstones)
//   Books App/cover-<id>.webp   one file per cover; a new image always gets a new id
//
// Merge rule: per book, the version with the newer updatedAt wins.
import * as db from './db.js';
import * as auth from './auth.js';
import { listFiles, findOrCreateFolder, uploadFile, downloadFile, deleteFile, accountEmail, AuthError } from './drive.js';
import { lib, loadBooks, onLocalChange } from './library.svelte.js';
import { coverState } from './covers.svelte.js';
import { extensionFor } from './image.js';

const FOLDER = 'Books App';
const LIBRARY = 'library.json';
const PENDING_KEY = 'books.sync.pending';
const LAST_KEY = 'books.sync.last';
const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;

export const sync = $state({
  configured: !!auth.CLIENT_ID,
  connected: auth.isConnected(),
  /** 'idle' | 'syncing' | 'needs-auth' | 'error' */
  status: 'idle',
  error: '',
  email: auth.getEmail(),
  lastSynced: Number(localStorage.getItem(LAST_KEY)) || 0,
  pending: localStorage.getItem(PENDING_KEY) === '1',
});

let changeCounter = 0;
let running = null;
let again = false;
let debounce;

function setPending(value) {
  sync.pending = value;
  if (value) localStorage.setItem(PENDING_KEY, '1');
  else localStorage.removeItem(PENDING_KEY);
}

export function syncNow() {
  if (!sync.configured || !sync.connected) return Promise.resolve();
  if (running) {
    again = true;
    return running;
  }
  running = run().finally(() => {
    running = null;
    if (again) {
      again = false;
      syncNow();
    }
  });
  return running;
}

/** Sync if a token is available, otherwise start the (mostly invisible) Google redirect. */
export function syncOrReconnect() {
  if (auth.getToken()) syncNow();
  else auth.reconnect();
}

function merge(local, remote) {
  const localById = new Map(local.map((b) => [b.id, b]));
  const remoteById = new Map(remote.map((b) => [b.id, b]));
  const merged = new Map(remoteById);
  let remoteChanged = false;
  for (const l of local) {
    const r = remoteById.get(l.id);
    if (!r || l.updatedAt > r.updatedAt) {
      merged.set(l.id, l);
      remoteChanged = true;
    }
  }
  const toLocal = remote.filter((r) => {
    const l = localById.get(r.id);
    return !l || r.updatedAt > l.updatedAt;
  });
  return { merged: [...merged.values()], toLocal, remoteChanged };
}

async function run() {
  if (!auth.getToken()) {
    sync.status = 'needs-auth';
    return;
  }
  const startCounter = changeCounter;
  sync.status = 'syncing';
  sync.error = '';
  try {
    if (!sync.email) {
      sync.email = await accountEmail();
      auth.setEmail(sync.email);
    }

    const folder = await findOrCreateFolder(FOLDER);
    const files = await listFiles(`'${folder.id}' in parents and trashed=false`);
    const libraryFile = files.find((f) => f.name === LIBRARY);
    const remoteCovers = new Map();
    for (const f of files) {
      const m = /^cover-([\w-]+)\.\w+$/.exec(f.name);
      if (m) remoteCovers.set(m[1], f);
    }

    const remoteBooks = libraryFile ? ((await (await downloadFile(libraryFile.id)).json()).books ?? []) : [];
    const localBooks = await db.getAllBooks();
    const { merged, toLocal, remoteChanged } = merge(localBooks, remoteBooks);

    // Covers: upload what Drive lacks, download what this device lacks.
    const wanted = new Set(merged.filter((b) => !b.deleted && b.coverId).map((b) => b.coverId));
    const localCovers = new Set(await db.coverIds());
    let downloaded = false;
    for (const id of wanted) {
      if (!remoteCovers.has(id) && localCovers.has(id)) {
        const blob = await db.getCover(id);
        const file = await uploadFile({ name: `cover-${id}.${extensionFor(blob.type)}`, parent: folder.id, blob });
        remoteCovers.set(id, file);
      } else if (remoteCovers.has(id) && !localCovers.has(id)) {
        const blob = await (await downloadFile(remoteCovers.get(id).id)).blob();
        await db.putCover(id, blob);
        downloaded = true;
      }
    }

    // Upload covers before the library, so other devices never see a book whose cover is missing.
    if (remoteChanged || !libraryFile) {
      const blob = new Blob([JSON.stringify({ version: 1, books: merged })], { type: 'application/json' });
      await uploadFile({ fileId: libraryFile?.id, name: LIBRARY, parent: folder.id, blob });
    }

    if (toLocal.length) {
      await db.mergeBooks(toLocal);
      await loadBooks();
    }

    // Clean up covers nobody references any more.
    for (const id of localCovers) {
      if (!wanted.has(id) && !lib.books.some((b) => b.coverId === id)) await db.deleteCover(id);
    }
    for (const [id, file] of remoteCovers) {
      if (!wanted.has(id) && Date.now() - Date.parse(file.createdTime) > ORPHAN_GRACE_MS) await deleteFile(file.id);
    }

    if (downloaded) coverState.version++;
    if (changeCounter === startCounter) setPending(false);
    sync.lastSynced = Date.now();
    localStorage.setItem(LAST_KEY, String(sync.lastSynced));
    sync.status = 'idle';
  } catch (e) {
    console.error(e);
    if (e instanceof AuthError) {
      sync.status = 'needs-auth';
    } else {
      sync.status = 'error';
      sync.error = e.message || String(e);
    }
  }
}

/** Call once on startup, after handleRedirect(). */
export function initSync(redirectResult) {
  if (!sync.configured) return;
  // Re-read: handleRedirect() may have just completed a sign-in.
  sync.connected = auth.isConnected();
  sync.email = auth.getEmail();

  if (redirectResult && redirectResult !== 'ok' && redirectResult !== 'redirecting') {
    sync.status = 'error';
    sync.error =
      redirectResult === 'access_denied' ? 'Google access was not granted.' : `Sign-in failed (${redirectResult}).`;
  }

  onLocalChange(() => {
    changeCounter++;
    if (!sync.connected) return;
    setPending(true);
    clearTimeout(debounce);
    debounce = setTimeout(() => (auth.getToken() ? syncNow() : (sync.status = 'needs-auth')), 1500);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && auth.getToken() && Date.now() - sync.lastSynced > 60_000) syncNow();
  });

  if (!sync.connected) return;
  if (auth.getToken()) syncNow();
  else if (sync.status !== 'error') sync.status = 'needs-auth';
}

export function connect() {
  auth.signIn();
}

export async function disconnect() {
  await auth.disconnect();
  sync.connected = false;
  sync.email = null;
  sync.status = 'idle';
  sync.error = '';
  setPending(false);
  localStorage.removeItem(LAST_KEY);
  sync.lastSynced = 0;
}
