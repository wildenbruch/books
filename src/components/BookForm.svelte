<script>
  import { onMount, untrack } from 'svelte';
  import StarRating from './StarRating.svelte';
  import { processCover } from '../lib/image.js';
  import { coverUrl } from '../lib/covers.svelte.js';
  import { today } from '../lib/dates.js';

  let { book = null, onsave, ondelete } = $props();

  // The form edits a copy: capture the book's values once when the sheet opens.
  const initial = untrack(() => book);
  let title = $state(initial?.title ?? '');
  let author = $state(initial?.author ?? '');
  let series = $state(initial?.series ?? '');
  let readOn = $state(initial?.readOn ?? today());
  let rating = $state(initial?.rating ?? 0);
  let coverBlob = $state(null);
  let removeCover = $state(false);
  let preview = $state(null);
  let busy = $state(false);
  let error = $state('');

  onMount(async () => {
    if (book?.coverId) preview = await coverUrl(book.coverId);
  });

  async function pick(e) {
    const file = e.currentTarget.files?.[0];
    e.currentTarget.value = '';
    if (!file) return;
    busy = true;
    error = '';
    try {
      coverBlob = await processCover(file);
      preview = URL.createObjectURL(coverBlob);
      removeCover = false;
    } catch {
      error = 'That image could not be read. Try a JPEG or PNG.';
    } finally {
      busy = false;
    }
  }

  function clearCover() {
    coverBlob = null;
    preview = null;
    removeCover = true;
  }

  async function submit(e) {
    e.preventDefault();
    if (!title.trim() || busy) return;
    busy = true;
    try {
      await onsave({
        id: book?.id,
        title: title.trim(),
        author: author.trim(),
        series: series.trim(),
        readOn,
        rating,
        coverBlob,
        removeCover,
      });
    } finally {
      busy = false;
    }
  }

  function remove() {
    if (confirm(`Delete “${book.title}”?`)) ondelete(book.id);
  }
</script>

<form onsubmit={submit}>
  <label class="field">
    <span>Title</span>
    <input class="input" bind:value={title} placeholder="Book title" autocomplete="off" required />
  </label>
  <label class="field">
    <span>Author</span>
    <input class="input" bind:value={author} placeholder="Name" autocomplete="off" />
  </label>
  <label class="field">
    <span>Series <em class="optional">optional</em></span>
    <input class="input" bind:value={series} placeholder="e.g. Mistborn" autocomplete="off" />
  </label>
  <label class="field">
    <span>Read on</span>
    <input class="input" type="date" bind:value={readOn} />
  </label>

  <div class="field">
    <span>Cover</span>
    <div class="cover-row">
      <div class={["thumb", { empty: !preview }]}>
        {#if preview}
          <img src={preview} alt="Cover preview" />
        {:else}
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              d="M4 16l4.5-4.5 3 3L15 11l5 5M4 5h16v14H4z"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linejoin="round"
            />
          </svg>
        {/if}
      </div>
      <div class="cover-actions">
        <label class="btn secondary small">
          {preview ? 'Replace' : 'Choose image'}
          <input class="visually-hidden" type="file" accept="image/*" onchange={pick} />
        </label>
        {#if preview}
          <button type="button" class="btn danger small" onclick={clearCover}>Remove</button>
        {/if}
      </div>
    </div>
    {#if error}<p class="error">{error}</p>{/if}
  </div>

  <div class="field">
    <span>Rating</span>
    <StarRating bind:value={rating} />
  </div>

  <div class="actions">
    <button class="btn" type="submit" disabled={!title.trim() || busy}>Save</button>
    {#if book}
      <button type="button" class="btn danger" onclick={remove}>Delete</button>
    {/if}
  </div>
</form>

<style>
  .optional {
    font-style: normal;
    font-weight: 400;
    color: var(--muted);
    font-size: 13px;
    margin-left: 4px;
  }
  .cover-row {
    display: flex;
    align-items: center;
    gap: 16px;
  }
  .thumb {
    width: 64px;
    aspect-ratio: 2 / 3;
    border-radius: 6px;
    overflow: hidden;
    flex: none;
    display: grid;
    place-items: center;
    color: var(--muted);
    background: color-mix(in srgb, var(--muted) 10%, transparent);
  }
  .thumb.empty {
    border: 1px dashed var(--border);
  }
  .thumb img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
  .cover-actions {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
  }
  .small {
    height: 38px;
    font-size: 15px;
    font-weight: 500;
  }
  .error {
    margin: 0;
    color: var(--danger);
    font-size: 14px;
  }
  .actions {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 26px;
  }
  .actions .btn[type='submit'] {
    min-width: 100px;
  }
  @media (max-width: 600px) {
    .actions .btn[type='submit'] {
      flex: 1;
      height: 50px;
    }
    .actions {
      gap: 12px;
    }
  }
</style>
