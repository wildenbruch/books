<script>
  import CoverArt from './CoverArt.svelte';

  import { FUTURE } from '../lib/dates.js';

  let { book, onclick } = $props();
  // A future read has no rating yet, unless one was given.
  let rated = $derived(book.readOn !== FUTURE || book.rating > 0);
</script>

<button
  class="card"
  {onclick}
  aria-label="{book.title}{book.author ? ` by ${book.author}` : ''}, {rated ? `${book.rating} of 5` : 'future read'}"
>
  <CoverArt {book} />
  {#if rated}<span class="badge">{book.rating} / 5</span>{/if}
</button>

<style>
  .card {
    position: relative;
    display: block;
    width: 100%;
    padding: 0;
    border: 0;
    border-radius: 6px;
    overflow: hidden;
    background: none;
    box-shadow: var(--shadow);
    transition: transform 0.18s ease, box-shadow 0.18s ease;
  }
  .card:active {
    transform: scale(0.97);
  }
  @media (hover: hover) {
    .card:hover {
      transform: translateY(-3px);
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.08), 0 14px 28px rgba(0, 0, 0, 0.14);
    }
  }
  .badge {
    position: absolute;
    top: 8px;
    right: 8px;
    padding: 3px 8px;
    border-radius: 7px;
    background: rgba(255, 255, 255, 0.94);
    color: #141414;
    font-size: 13px;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
  }
  @media (max-width: 600px) {
    .badge {
      top: 5px;
      right: 5px;
      padding: 2px 6px;
      font-size: 11px;
      border-radius: 6px;
    }
  }
</style>
