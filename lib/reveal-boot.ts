/**
 * Runs before first paint so `[data-reveal]` content doesn't flash before fading in.
 * Un-hides everything after 3s if the reveal observer never starts (e.g. the app fails to hydrate).
 * `components/site/reveal-root.tsx` sets `window.__icsReveal` once it is running.
 */
export const REVEAL_BOOT_SCRIPT =
  "document.documentElement.classList.add('reveal-ready');" +
  "setTimeout(function(){if(!window.__icsReveal)document.documentElement.classList.remove('reveal-ready')},3000);";
