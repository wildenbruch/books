import * as db from './db.js';

/** Bumped when covers arrive from sync, so components retry missing ones. */
export const coverState = $state({ version: 0 });

const urls = new Map();

export async function coverUrl(id) {
  if (!id) return null;
  if (urls.has(id)) return urls.get(id);
  const blob = await db.getCover(id);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urls.set(id, url);
  return url;
}
