<script>
  /** Modal dialog: centered card on desktop, bottom sheet on phones. */
  let { open = false, title, onclose, children } = $props();
  let dialog;

  $effect(() => {
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  });
</script>

<dialog
  bind:this={dialog}
  class="sheet"
  onclose={() => onclose?.()}
  onclick={(e) => {
    if (e.target === dialog) dialog.close();
  }}
>
  <div class="inner">
    <header>
      <h2>{title}</h2>
      <button class="close" onclick={() => dialog.close()} aria-label="Close">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" />
        </svg>
      </button>
    </header>
    {#if open}
      {@render children()}
    {/if}
  </div>
</dialog>

<style>
  .sheet {
    padding: 0;
    border: 0;
    border-radius: 18px;
    width: min(560px, calc(100vw - 32px));
    max-height: calc(100dvh - 48px);
    background: var(--surface);
    color: var(--text);
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.25);
    overscroll-behavior: contain;
  }
  .sheet[open] {
    animation: pop 0.2s cubic-bezier(0.2, 0.9, 0.3, 1.1);
  }
  .sheet::backdrop {
    background: var(--backdrop);
    backdrop-filter: blur(2px);
    -webkit-backdrop-filter: blur(2px);
  }
  .inner {
    padding: 28px 32px 32px;
  }
  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 20px;
  }
  h2 {
    margin: 0;
    font-size: 26px;
    font-weight: 700;
    letter-spacing: -0.02em;
  }
  .close {
    display: grid;
    place-items: center;
    width: 34px;
    height: 34px;
    border: 0;
    border-radius: 50%;
    background: color-mix(in srgb, var(--muted) 16%, transparent);
    color: var(--muted);
  }

  @keyframes pop {
    from {
      opacity: 0;
      transform: translateY(8px) scale(0.98);
    }
  }
  @keyframes slide {
    from {
      transform: translateY(100%);
    }
  }

  @media (max-width: 600px) {
    .sheet {
      width: 100%;
      max-width: 100%;
      margin: auto 0 0;
      max-height: 92dvh;
      border-radius: 20px 20px 0 0;
    }
    .sheet[open] {
      animation: slide 0.28s cubic-bezier(0.2, 0.9, 0.3, 1);
    }
    .inner {
      padding: 12px 20px calc(24px + env(safe-area-inset-bottom));
    }
    .inner::before {
      content: '';
      display: block;
      width: 38px;
      height: 5px;
      margin: 0 auto 14px;
      border-radius: 3px;
      background: var(--border);
    }
    h2 {
      font-size: 22px;
    }
  }
</style>
