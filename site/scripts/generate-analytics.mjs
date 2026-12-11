import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';

const envFile = new URL('../.env', import.meta.url);
if (existsSync(envFile)) process.loadEnvFile(envFile);
const id = (process.env.PUBLIC_GA_ID ?? '').trim();
if (id && !/^G-[A-Z0-9]+$/.test(id)) throw new Error(`PUBLIC_GA_ID must look like G-XXXXXXXXXX, got "${id}"`);

// Generated at build time so the calendar and the static notebook pages share one file.
await writeFile(new URL('../public/analytics.js', import.meta.url), `(() => {
  const id = ${JSON.stringify(id)};
  window.drTrack = () => {};
  if (!id || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return;
  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }
  gtag('js', new Date());
  gtag('config', id);
  window.drTrack = (name, params = {}) => gtag('event', name, params);
  let loaded = false;
  const load = () => {
    if (loaded) return;
    loaded = true;
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + id;
    document.head.append(script);
  };
  for (const type of ['pointerdown', 'keydown', 'scroll', 'touchstart']) addEventListener(type, load, { once: true, passive: true });
  addEventListener('load', () => setTimeout(load, 3500));
  document.addEventListener('click', (event) => {
    const el = event.target.closest && event.target.closest('[data-track]');
    if (!el) return;
    const params = {};
    for (const [key, value] of Object.entries(el.dataset)) {
      if (key.startsWith('track') && key !== 'track') params[key.slice(5).toLowerCase()] = value;
    }
    window.drTrack(el.dataset.track, params);
  });
})();
`);
console.log(id ? `analytics: GA4 ${id}` : 'analytics: disabled (set PUBLIC_GA_ID to enable)');
