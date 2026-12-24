import * as db from './db.js';

class Library {
  books = $state.raw([]);
  loaded = $state(false);
}
export const lib = new Library();

const changeListeners = new Set();
/** Called after every local edit (used to schedule a Drive sync). */
export function onLocalChange(fn) {
  changeListeners.add(fn);
}
const notify = () => changeListeners.forEach((fn) => fn());

export async function loadBooks() {
  lib.books = await db.getAllBooks();
  lib.loaded = true;
}

function replace(book) {
  lib.books = [...lib.books.filter((b) => b.id !== book.id), book];
}

/**
 * @param {{id?: string, title: string, author: string, series?: string, readOn: string, rating: number|null,
 *          coverBlob?: Blob|null, removeCover?: boolean}} input
 */
export async function saveBook(input) {
  const existing = input.id ? lib.books.find((b) => b.id === input.id) : null;
  let coverId = existing?.coverId ?? null;
  const oldCover = coverId;

  if (input.coverBlob) {
    coverId = crypto.randomUUID();
    await db.putCover(coverId, input.coverBlob);
  } else if (input.removeCover) {
    coverId = null;
  }

  const book = {
    id: existing?.id ?? crypto.randomUUID(),
    title: input.title,
    author: input.author,
    series: input.series || '',
    readOn: input.readOn,
    rating: input.rating,
    coverId,
    createdAt: existing?.createdAt ?? Date.now(),
    updatedAt: Date.now(),
  };
  await db.putBook(book);
  if (oldCover && oldCover !== coverId) await db.deleteCover(oldCover);
  replace(book);
  notify();
  return book;
}

export async function deleteBook(id) {
  const existing = lib.books.find((b) => b.id === id);
  if (!existing) return;
  // Keep a tombstone so the deletion syncs to other devices.
  const tombstone = { id, deleted: true, coverId: null, updatedAt: Date.now() };
  await db.putBook(tombstone);
  if (existing.coverId) await db.deleteCover(existing.coverId);
  replace(tombstone);
  notify();
}
