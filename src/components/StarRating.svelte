<script>
  /** 0–5 in half steps, or null for unrated. Tap or drag across the stars; arrow keys also work. */
  let { value = $bindable(null), readonly = false, size = 34 } = $props();
  let row;
  let dragging = false;

  const STAR = 'M12 2.6l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.4l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z';

  function fromPointer(e) {
    const rect = row.getBoundingClientRect();
    const raw = ((e.clientX - rect.left) / rect.width) * 5;
    value = raw < 0.2 ? 0 : Math.min(5, Math.max(0.5, Math.ceil(raw * 2) / 2));
  }
  function down(e) {
    if (readonly) return;
    dragging = true;
    row.setPointerCapture(e.pointerId);
    fromPointer(e);
  }
  function move(e) {
    if (dragging) fromPointer(e);
  }
  function up() {
    dragging = false;
  }
  function key(e) {
    if (readonly) return;
    const step = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, Home: -5, End: 5 }[e.key];
    if (step === undefined) return;
    e.preventDefault();
    value = Math.min(5, Math.max(0, (value ?? 0) + step));
  }
  let text = $derived(value === null ? 'Unrated' : `${value} out of 5`);
  const fill = (i) => Math.min(1, Math.max(0, value - i)) * 100;
</script>

<div class={['rating', { readonly }]}>
  {#if !readonly}
    <button
      type="button"
      class="unrate"
      aria-label="Unrated"
      aria-pressed={value === null}
      title="Unrated"
      onclick={() => (value = null)}
      style:--size="{size}px"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <!-- Scaled down by the stroke width, so the outline ends where the filled stars do. -->
        <path d={STAR} transform="translate(12 11.65) scale(0.918) translate(-12 -11.65)" />
        <path d="M4 3.65l16 16" stroke-linecap="round" />
      </svg>
    </button>
  {/if}
  <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
  <div
    bind:this={row}
    class="stars"
    role={readonly ? 'img' : 'slider'}
    tabindex={readonly ? undefined : 0}
    aria-label="Rating"
    aria-valuemin={readonly ? undefined : 0}
    aria-valuemax={readonly ? undefined : 5}
    aria-valuenow={readonly ? undefined : (value ?? 0)}
    aria-valuetext={text}
    onpointerdown={down}
    onpointermove={move}
    onpointerup={up}
    onpointercancel={up}
    onkeydown={key}
    style:--size="{size}px"
  >
    {#each [0, 1, 2, 3, 4] as i}
      <span class="star">
        <svg viewBox="0 0 24 24" class="off" aria-hidden="true"><path d={STAR} /></svg>
        <span class="on" style:width="{fill(i)}%">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d={STAR} /></svg>
        </span>
      </span>
    {/each}
  </div>
  {#if !readonly}
    <span class="label">{text}</span>
  {/if}
</div>

<style>
  .rating {
    display: flex;
    align-items: center;
    gap: 14px;
  }
  .unrate {
    flex: none;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: none;
    color: var(--muted);
    opacity: 0.55;
    cursor: pointer;
  }
  .unrate[aria-pressed='true'] {
    color: var(--text);
    opacity: 1;
  }
  .unrate:focus-visible {
    outline: 2px solid var(--accent);
    outline-offset: 2px;
  }
  .unrate svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
  }
  .stars {
    display: flex;
    gap: 4px;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    cursor: pointer;
    outline: none;
    border-radius: 6px;
  }
  .stars:focus-visible {
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--muted) 30%, transparent);
  }
  .readonly .stars {
    cursor: default;
    gap: 2px;
  }
  .star {
    position: relative;
    width: var(--size);
    height: var(--size);
  }
  svg {
    display: block;
    width: var(--size);
    height: var(--size);
    stroke-linejoin: round;
  }
  .off {
    fill: var(--star-off);
  }
  .on {
    position: absolute;
    inset: 0 auto 0 0;
    overflow: hidden;
    transition: width 0.08s ease;
  }
  .on svg {
    fill: var(--text);
  }
  .label {
    color: var(--muted);
    font-size: 15px;
    font-variant-numeric: tabular-nums;
  }
</style>
