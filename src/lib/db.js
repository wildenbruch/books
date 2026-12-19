// Tiny IndexedDB wrapper. Stores: books (keyPath id), covers (blobs by cover id), meta.
let dbPromise;

function open() {
  dbPromise ??= new Promise((resolve, reject) => {
    const req = indexedDB.open('books', 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      db.createObjectStore('books', { keyPath: 'id' });
      db.createObjectStore('covers');
      db.createObjectStore('meta');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(store, mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const out = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(out instanceof IDBRequest ? out.result : out);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error);
  });
}

export const getAllBooks = () => run('books', 'readonly', (s) => s.getAll());
export const putBook = (book) => run('books', 'readwrite', (s) => s.put(book));

/** Writes incoming books only where they are newer than what is stored (safe against concurrent edits). */
export function mergeBooks(incoming) {
  return run('books', 'readwrite', (s) => {
    for (const book of incoming) {
      const get = s.get(book.id);
      get.onsuccess = () => {
        if (!get.result || get.result.updatedAt < book.updatedAt) s.put(book);
      };
    }
  });
}

export const getCover = (id) => run('covers', 'readonly', (s) => s.get(id));
export const putCover = (id, blob) => run('covers', 'readwrite', (s) => s.put(blob, id));
export const deleteCover = (id) => run('covers', 'readwrite', (s) => s.delete(id));
export const coverIds = () => run('covers', 'readonly', (s) => s.getAllKeys());
