<script>
  import CoverArt from './CoverArt.svelte';
  import StarRating from './StarRating.svelte';
  import { formatDate, FUTURE } from '../lib/dates.js';
  import { ratingOf } from '../lib/rating.js';

  let { book, onedit } = $props();
  let rating = $derived(ratingOf(book));
</script>

<div class="details">
  <div class="cover"><CoverArt {book} /></div>
  <div class="meta">
    <h3>{book.title}</h3>
    {#if book.author}<p class="author">{book.author}</p>{/if}
    <dl>
      {#if book.series}
        <dt>Series</dt>
        <dd>{book.series}</dd>
      {/if}
      {#if book.readOn === FUTURE}
        <dt class="full">Future read</dt>
      {:else}
        <dt>Read on</dt>
        <dd>{formatDate(book.readOn)}</dd>
      {/if}
      {#if rating !== null}
        <dt>Rating</dt>
        <dd class="rating">
          <StarRating value={rating} readonly size={18} />
          <span>{rating} / 5</span>
        </dd>
      {:else if book.readOn !== FUTURE}
        <dt>Rating</dt>
        <dd>Unrated</dd>
      {/if}
    </dl>
  </div>
</div>
<button class="btn" onclick={onedit}>Edit</button>

<style>
  .details {
    display: flex;
    gap: 24px;
    margin-bottom: 28px;
  }
  .cover {
    width: 132px;
    flex: none;
    border-radius: 6px;
    overflow: hidden;
    box-shadow: var(--shadow);
  }
  .meta {
    min-width: 0;
  }
  h3 {
    margin: 2px 0 4px;
    font-size: 24px;
    line-height: 1.2;
    letter-spacing: -0.01em;
  }
  .author {
    margin: 0 0 16px;
    color: var(--muted);
    font-size: 17px;
  }
  dl {
    margin: 0;
    display: grid;
    grid-template-columns: auto 1fr;
    gap: 8px 14px;
    font-size: 15px;
  }
  dt {
    color: var(--muted);
  }
  dd {
    margin: 0;
  }
  dt.full {
    grid-column: 1 / -1;
  }
  .rating {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .btn {
    min-width: 100px;
  }
  @media (max-width: 600px) {
    .details {
      gap: 18px;
    }
    .cover {
      width: 110px;
    }
    h3 {
      font-size: 21px;
    }
    .btn {
      width: 100%;
      height: 50px;
    }
  }
</style>
