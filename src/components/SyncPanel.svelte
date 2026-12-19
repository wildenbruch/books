<script>
  import { sync, connect, disconnect, syncOrReconnect } from '../lib/sync.svelte.js';
  import { timeAgo } from '../lib/dates.js';

  let statusText = $derived.by(() => {
    if (sync.status === 'syncing') return 'Syncing…';
    if (sync.status === 'needs-auth') return sync.pending ? 'Changes waiting to sync' : 'Tap Sync to update';
    if (sync.status === 'error') return sync.error;
    return sync.lastSynced ? `Synced ${timeAgo(sync.lastSynced)}` : 'Not synced yet';
  });

  function confirmDisconnect() {
    if (confirm('Stop syncing? Your books stay on this device and in Google Drive.')) disconnect();
  }
</script>

{#if !sync.configured}
  <p class="lead">
    Sync keeps your books in your own Google Drive, so they're backed up and available on all your devices.
  </p>
  <p class="note">
    It isn't set up yet: this copy of the app has no Google client ID. Create one in Google Cloud (see
    “Google Drive sync setup” in the README), then put it in <code>.env.local</code> as
    <code>VITE_GOOGLE_CLIENT_ID</code> and restart the dev server. For the GitHub Pages version, add it as
    the repository variable <code>GOOGLE_CLIENT_ID</code>.
  </p>
  <p class="note">Until then, your books are saved on this device only.</p>
{:else if !sync.connected}
  <p class="lead">
    Keep your books in your own Google Drive, so they're backed up and available on all your devices.
  </p>
  <p class="note">
    The app can only see the files it creates (a <strong>Books App</strong> folder), nothing else in your Drive.
  </p>
  <button class="btn" onclick={connect}>Connect Google Drive</button>
{:else}
  <div class="account">
    <div class="avatar" aria-hidden="true">{(sync.email ?? 'G')[0].toUpperCase()}</div>
    <div>
      <div class="email">{sync.email ?? 'Google Drive'}</div>
      <div class={['status', { error: sync.status === 'error' }]}>{statusText}</div>
    </div>
  </div>
  <div class="actions">
    <button class="btn" onclick={syncOrReconnect} disabled={sync.status === 'syncing'}>Sync now</button>
    <button class="btn secondary" onclick={confirmDisconnect}>Disconnect</button>
  </div>
{/if}

<style>
  .lead {
    margin: 0 0 12px;
    font-size: 16px;
    line-height: 1.45;
  }
  .note {
    margin: 0 0 24px;
    color: var(--muted);
    font-size: 14px;
    line-height: 1.45;
  }
  code {
    font-size: 13px;
    padding: 1px 5px;
    border-radius: 5px;
    background: color-mix(in srgb, var(--muted) 14%, transparent);
    color: var(--text);
    white-space: nowrap;
  }
  .account {
    display: flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 24px;
  }
  .avatar {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    background: var(--accent);
    color: var(--accent-text);
    font-weight: 600;
    flex: none;
  }
  .email {
    font-weight: 600;
    word-break: break-all;
  }
  .status {
    color: var(--muted);
    font-size: 14px;
    margin-top: 2px;
  }
  .status.error {
    color: var(--danger);
  }
  .actions {
    display: flex;
    gap: 10px;
  }
  @media (max-width: 600px) {
    .btn {
      height: 50px;
    }
    .actions .btn,
    p ~ .btn {
      flex: 1;
      width: 100%;
    }
  }
</style>
