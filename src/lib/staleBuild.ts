const KEY = "ys_stale_reload_at";

/**
 * Pages are downloaded when they are opened. A tab left open across a deploy asks for files that are gone,
 * so reload once to pick up the new release. The time check stops a reload loop if the file is truly missing.
 */
export function reloadOnStaleBuild() {
  window.addEventListener("vite:preloadError", () => {
    if (!navigator.onLine) return;
    try {
      if (Date.now() - Number(sessionStorage.getItem(KEY) ?? 0) < 60_000) return;
      sessionStorage.setItem(KEY, String(Date.now()));
    } catch {
      return; // cannot remember the reload, so do not risk a loop
    }
    window.location.reload();
  });
}
