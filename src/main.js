import { mount } from 'svelte';
import '@fontsource/caveat-brush/400.css';
import './app.css';
import App from './App.svelte';
import { handleRedirect } from './lib/auth.js';
import { initSync } from './lib/sync.svelte.js';
import { loadBooks } from './lib/library.svelte.js';

// Must run first: an OAuth redirect lands here with the token in the URL fragment.
const redirectResult = handleRedirect();

if (redirectResult !== 'redirecting') {
  mount(App, { target: document.getElementById('app') });
  loadBooks().then(() => initSync(redirectResult));
}

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.register('./sw.js');
}
