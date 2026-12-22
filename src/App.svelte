<script>
  import { lib, saveBook, deleteBook } from './lib/library.svelte.js';
  import BookCard from './components/BookCard.svelte';
  import BookForm from './components/BookForm.svelte';
  import BookDetails from './components/BookDetails.svelte';
  import Sheet from './components/Sheet.svelte';
  import SyncButton from './components/SyncButton.svelte';
  import SyncPanel from './components/SyncPanel.svelte';
  import { FUTURE } from './lib/dates.js';

  let query = $state('');
  let detailsId = $state(null);
  /** null = closed, 'new' = add, otherwise the id of the book being edited */
  let editing = $state(null);
  let syncOpen = $state(false);

  const normalize = (s) =>
    (s ?? '')
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();

  let books = $derived(lib.books.filter((b) => !b.deleted));
  /** A query that is only a rating (0–5, half steps, "4.5" or "4,5") filters by exact rating. */
  function ratingQuery(q) {
    const m = /^\s*([0-5])(?:[.,](0|5))?\s*$/.exec(q);
    if (!m) return null;
    const value = Number(m[1]) + (m[2] === '5' ? 0.5 : 0);
    return value <= 5 ? value : null;
  }

  let filtered = $derived.by(() => {
    const rating = ratingQuery(query);
    // Unrated future reads aren't "rated 0", so they stay out of a rating search.
    if (rating !== null)
      return books.filter((b) => b.rating === rating && !(b.readOn === FUTURE && b.rating === 0));
    const terms = normalize(query).split(/\s+/).filter(Boolean);
    if (!terms.length) return books;
    return books.filter((b) => {
      const hay = normalize(`${b.title} ${b.author} ${b.series ?? ''}`);
      return terms.every((t) => hay.includes(t));
    });
  });
  // Future reads come first, then the newest finish dates, then books without a date.
  const sortKey = (b) => (b.readOn === FUTURE ? '9999' : b.readOn ?? '');
  let groups = $derived.by(() => {
    const sorted = [...filtered].sort(
      (a, b) => sortKey(b).localeCompare(sortKey(a)) || b.createdAt - a.createdAt
    );
    const map = new Map();
    for (const book of sorted) {
      const year = book.readOn === FUTURE ? 'Future reads' : book.readOn ? book.readOn.slice(0, 4) : 'No date';
      if (!map.has(year)) map.set(year, []);
      map.get(year).push(book);
    }
    return [...map];
  });

  let detailsBook = $derived(books.find((b) => b.id === detailsId));
  let editingBook = $derived(editing && editing !== 'new' ? books.find((b) => b.id === editing) : null);

  async function onsave(input) {
    await saveBook(input);
    editing = null;
  }
  async function ondelete(id) {
    await deleteBook(id);
    editing = null;
  }
  function edit() {
    const id = detailsId;
    detailsId = null;
    editing = id;
  }
</script>

<main>
  <header class="top">
    <h1>Books</h1>
    <div class="top-actions">
      <SyncButton onclick={() => (syncOpen = true)} />
      <button class="btn add" onclick={() => (editing = 'new')}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M12 5v14M5 12h14" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" />
        </svg>
        <span>Add book</span>
      </button>
    </div>
  </header>

  <div class="toolbar">
    <span class="count">
      {#if query.trim() && filtered.length !== books.length}
        {filtered.length} of {books.length} books
      {:else}
        {books.length} {books.length === 1 ? 'book' : 'books'}
      {/if}
    </span>
    <label class="search">
      <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" stroke-width="2" />
        <path d="M16 16l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
      </svg>
      <span class="visually-hidden">Search</span>
      <input
        class="input"
        type="search"
        bind:value={query}
        placeholder="Search title, author or series"
        autocomplete="off"
        enterkeyhint="search"
      />
    </label>
  </div>

  {#if lib.loaded && books.length === 0}
    <div class="empty">
      <p class="empty-title">No books yet</p>
      <p>Add the first book you've finished.</p>
      <button class="btn" onclick={() => (editing = 'new')}>Add book</button>
    </div>
  {:else if lib.loaded && filtered.length === 0}
    <div class="empty">
      <p class="empty-title">No matches</p>
      {#if ratingQuery(query) !== null}
        <p>No books rated {ratingQuery(query)} / 5.</p>
      {:else}
        <p>Nothing found for “{query.trim()}”.</p>
      {/if}
    </div>
  {/if}

  {#each groups as [year, items] (year)}
    <section>
      <h2>{year}</h2>
      <div class="grid">
        {#each items as book (book.id)}
          <BookCard {book} onclick={() => (detailsId = book.id)} />
        {/each}
      </div>
    </section>
  {/each}
</main>

<Sheet open={!!detailsBook} title="Details" onclose={() => (detailsId = null)}>
  <BookDetails book={detailsBook} onedit={edit} />
</Sheet>

<Sheet open={editing !== null} title={editingBook ? 'Edit book' : 'Add book'} onclose={() => (editing = null)}>
  <BookForm book={editingBook} {onsave} {ondelete} />
</Sheet>

<Sheet open={syncOpen} title="Google Drive sync" onclose={() => (syncOpen = false)}>
  <SyncPanel />
</Sheet>

<style>
  main {
    max-width: 1080px;
    margin: 0 auto;
    padding: calc(56px + env(safe-area-inset-top)) max(24px, env(safe-area-inset-right))
      calc(64px + env(safe-area-inset-bottom)) max(24px, env(safe-area-inset-left));
  }
  .top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    margin-bottom: 44px;
  }
  h1 {
    margin: 0;
    font-family: 'Caveat Brush', cursive;
    font-weight: 400;
    font-size: 68px;
    line-height: 1;
    letter-spacing: 0.01em;
  }
  .top-actions {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .add {
    height: 48px;
    padding: 0 22px;
    font-size: 17px;
  }
  .toolbar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    padding-bottom: 18px;
    margin-bottom: 28px;
    border-bottom: 1px solid var(--border);
  }
  .count {
    color: var(--muted);
    font-size: 17px;
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  .search {
    position: relative;
    width: min(320px, 100%);
  }
  .search svg {
    position: absolute;
    left: 13px;
    top: 50%;
    transform: translateY(-50%);
    color: var(--muted);
    pointer-events: none;
  }
  .search .input {
    padding-left: 38px;
  }
  section {
    margin-bottom: 40px;
  }
  h2 {
    margin: 0 0 16px;
    font-size: 18px;
    font-weight: 500;
    color: var(--muted);
    font-variant-numeric: tabular-nums;
  }
  .grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
    gap: 24px 20px;
  }
  .empty {
    text-align: center;
    padding: 64px 16px;
    color: var(--muted);
  }
  .empty p {
    margin: 0 0 6px;
  }
  .empty-title {
    color: var(--text);
    font-size: 20px;
    font-weight: 600;
  }
  .empty .btn {
    margin-top: 20px;
  }

  @media (max-width: 600px) {
    main {
      padding-top: calc(24px + env(safe-area-inset-top));
      padding-left: max(16px, env(safe-area-inset-left));
      padding-right: max(16px, env(safe-area-inset-right));
    }
    .top {
      margin-bottom: 24px;
    }
    h1 {
      font-size: 54px;
    }
    .add {
      width: 44px;
      height: 44px;
      padding: 0;
      border-radius: 50%;
    }
    .add span {
      display: none;
    }
    .toolbar {
      flex-direction: column-reverse;
      align-items: stretch;
      gap: 12px;
      margin-bottom: 20px;
      padding-bottom: 14px;
    }
    .search {
      width: 100%;
    }
    .count {
      font-size: 15px;
    }
    .grid {
      grid-template-columns: repeat(3, 1fr);
      gap: 14px 12px;
    }
    section {
      margin-bottom: 28px;
    }
    h2 {
      font-size: 16px;
      margin-bottom: 12px;
    }
  }
</style>
