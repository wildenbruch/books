<script>
  import { coverUrl, coverState } from '../lib/covers.svelte.js';

  /** Uploaded cover, or a generated typographic cover when there is none. */
  let { book } = $props();
  let url = $state(null);

  $effect(() => {
    const id = book.coverId;
    coverState.version; // retry when sync downloads covers
    let cancelled = false;
    coverUrl(id).then((u) => {
      if (!cancelled) url = u;
    });
    return () => (cancelled = true);
  });

  const PALETTE = ['#3a3a3c', '#5b5b5f', '#7c7c80', '#46525e', '#5e5246', '#44554b', '#6a4a4a', '#4b4866'];
  function hash(s) {
    let h = 0;
    for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
    return Math.abs(h);
  }
  let h = $derived(hash(book.id));
  let bg = $derived(PALETTE[h % PALETTE.length]);
  let shape = $derived(['circle', 'leaf', 'square', 'arch'][(h >> 3) % 4]);
</script>

<div class="cover">
  {#if url}
    <img src={url} alt="" draggable="false" />
  {:else}
    <div class="generated" style:background={bg}>
      <span class="shape {shape}"></span>
      <span class="title">{book.title}</span>
      {#if book.author}<span class="author">{book.author}</span>{/if}
    </div>
  {/if}
</div>

<style>
  .cover {
    position: relative;
    width: 100%;
    aspect-ratio: 2 / 3;
    overflow: hidden;
    border-radius: inherit;
    background: var(--border);
    container-type: inline-size;
  }
  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  .generated {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-rows: 1fr auto auto;
    justify-items: center;
    align-items: center;
    gap: 3cqw;
    padding: 18cqw 8cqw 9cqw;
    color: #fff;
    font-family: 'Iowan Old Style', 'Palatino', Georgia, serif;
    text-align: center;
  }
  .author {
    font-size: 6cqw;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    opacity: 0.75;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .title {
    font-size: 11cqw;
    line-height: 1.15;
    font-weight: 600;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
  .shape {
    width: 56cqw;
    aspect-ratio: 1;
    background: rgba(255, 255, 255, 0.28);
  }
  .circle {
    border-radius: 50%;
  }
  .leaf {
    border-radius: 50% 0 50% 0;
  }
  .square {
    border-radius: 4px;
  }
  .arch {
    border-radius: 50% 50% 0 0;
  }
</style>
