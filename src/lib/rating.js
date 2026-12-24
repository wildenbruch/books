import { FUTURE } from './dates.js';

/**
 * Unrated books have the rating null; 0 is a real rating.
 * Future reads saved before "unrated" existed carry a 0 that nobody chose, so it counts as unrated.
 */
export function ratingOf(book) {
  if (book.readOn === FUTURE && !book.rating) return null;
  return book.rating ?? null;
}
