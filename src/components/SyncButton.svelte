<script>
  import { sync } from '../lib/sync.svelte.js';

  let { onclick } = $props();
  let attention = $derived(sync.connected && (sync.status === 'needs-auth' || sync.status === 'error'));
  let label = $derived(
    !sync.connected
      ? 'Set up sync'
      : sync.status === 'syncing'
        ? 'Syncing'
        : attention
          ? 'Sync needed'
          : 'Synced'
  );
</script>

<button {onclick} aria-label={label} title={label} class={['sync', { spin: sync.status === 'syncing' }]}>
  <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
    {#if sync.status === 'syncing'}
      <path d="M20 12a8 8 0 1 1-2.34-5.66M20 4v4h-4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
    {:else}
      <path
        d="M7 18.5h10.5a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.5 9.1 4.75 4.75 0 0 0 7 18.5z"
        fill="none"
        stroke="currentColor"
        stroke-width="1.7"
        stroke-linejoin="round"
      />
      {#if sync.connected && !attention}
        <path d="M9.5 13.5l2 2 3.5-3.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" />
      {/if}
    {/if}
  </svg>
  {#if attention || (sync.connected && sync.pending && sync.status !== 'syncing')}
    <span class={['dot', { error: sync.status === 'error' }]}></span>
  {/if}
</button>

<style>
  .sync {
    position: relative;
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: var(--muted);
    transition: background 0.15s ease;
  }
  .sync:hover {
    background: color-mix(in srgb, var(--muted) 12%, transparent);
  }
  .spin svg {
    animation: spin 0.9s linear infinite;
  }
  .dot {
    position: absolute;
    top: 9px;
    right: 8px;
    width: 9px;
    height: 9px;
    border-radius: 50%;
    background: #e8a33d;
    box-shadow: 0 0 0 2px var(--bg);
  }
  .dot.error {
    background: var(--danger);
  }
  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }
</style>
