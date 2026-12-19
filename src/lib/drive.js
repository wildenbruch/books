// Minimal Google Drive v3 client. With the drive.file scope the app only sees files it created.
import { getToken, clearToken } from './auth.js';

const API = 'https://www.googleapis.com/drive/v3';
const UPLOAD = 'https://www.googleapis.com/upload/drive/v3';
const FOLDER_MIME = 'application/vnd.google-apps.folder';

export class AuthError extends Error {}

async function request(url, options = {}) {
  const token = getToken();
  if (!token) throw new AuthError('Not signed in');
  const res = await fetch(url, {
    ...options,
    headers: { ...options.headers, Authorization: `Bearer ${token}` },
  });
  if (res.status === 401) {
    clearToken();
    throw new AuthError('Session expired');
  }
  if (!res.ok) {
    let message = `${res.status}`;
    try {
      message = (await res.json()).error?.message ?? message;
    } catch {}
    throw new Error(`Google Drive: ${message}`);
  }
  return res;
}

const q = (s) => s.replace(/\\/g, '\\\\').replace(/'/g, "\\'");

export async function listFiles(query) {
  const files = [];
  let pageToken;
  do {
    const params = new URLSearchParams({
      q: query,
      fields: 'nextPageToken, files(id, name, createdTime)',
      pageSize: '1000',
      spaces: 'drive',
    });
    if (pageToken) params.set('pageToken', pageToken);
    const data = await (await request(`${API}/files?${params}`)).json();
    files.push(...data.files);
    pageToken = data.nextPageToken;
  } while (pageToken);
  return files;
}

export async function findOrCreateFolder(name) {
  const [found] = await listFiles(`name='${q(name)}' and mimeType='${FOLDER_MIME}' and trashed=false`);
  if (found) return found;
  const res = await request(`${API}/files?fields=id,name,createdTime`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, mimeType: FOLDER_MIME }),
  });
  return res.json();
}

/** Creates a file (multipart upload) or replaces the content of an existing one. */
export async function uploadFile({ fileId, name, parent, blob }) {
  if (fileId) {
    const res = await request(`${UPLOAD}/files/${fileId}?uploadType=media&fields=id,name,createdTime`, {
      method: 'PATCH',
      headers: { 'Content-Type': blob.type },
      body: blob,
    });
    return res.json();
  }
  const boundary = `b-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({ name, parents: [parent] });
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: ${blob.type}\r\n\r\n`,
    blob,
    `\r\n--${boundary}--`,
  ]);
  const res = await request(`${UPLOAD}/files?uploadType=multipart&fields=id,name,createdTime`, {
    method: 'POST',
    headers: { 'Content-Type': `multipart/related; boundary=${boundary}` },
    body,
  });
  return res.json();
}

export const downloadFile = (fileId) => request(`${API}/files/${fileId}?alt=media`);

export const deleteFile = (fileId) => request(`${API}/files/${fileId}`, { method: 'DELETE' });

export async function accountEmail() {
  const data = await (await request(`${API}/about?fields=user(emailAddress)`)).json();
  return data.user?.emailAddress ?? null;
}
